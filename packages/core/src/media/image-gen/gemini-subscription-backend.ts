import { execFile } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { constants } from 'node:fs'
import {
  mkdir,
  mkdtemp,
  open,
  opendir,
  realpath,
  rm,
  writeFile,
} from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { imageDimensions } from '../../attachments/image-dimensions'
import {
  cliSearchPath,
  resolveCliExecutable,
} from '../../bridge/cli-executable'
import { EmperorError } from '../../errors'
import type {
  ImageBackendRequest,
  ImageBackendResult,
  ImageGenerationBackend,
  ImageProviderStatus,
} from './types'

const exec = promisify(execFile)
const maxBytes = 32 * 1024 * 1024
const safeSettings = JSON.stringify({
  modelProvider: '',
  allowNonWorkspaceAccess: false,
  enableTerminalSandbox: true,
  toolPermission: 'request-review',
  permissions: {
    deny: [
      'command(*)',
      'mcp(*)',
      'read_url(*)',
      'execute_url(*)',
      'write_file(*)',
      'read_file(*)',
    ],
  },
})
type Cli = {
  file: string
  perl: string
  source: 'antigravity_cli' | 'gemini_cli'
}
type Run = (
  file: string,
  args: string[],
  cwd: string,
  timeout: number,
  signal?: AbortSignal,
) => Promise<string>

const runCli: Run = async (file, args, cwd, timeout, signal) => {
  const env: NodeJS.ProcessEnv = { PATH: cliSearchPath(), HOME: homedir() }
  for (const key of [
    'TMPDIR',
    'TEMP',
    'TMP',
    'USER',
    'LOGNAME',
    'LANG',
    'LC_ALL',
    'SSL_CERT_FILE',
    'SSL_CERT_DIR',
    'SystemRoot',
    'HTTPS_PROXY',
    'HTTP_PROXY',
    'NO_PROXY',
    'https_proxy',
    'http_proxy',
    'no_proxy',
  ]) {
    if (process.env[key]) env[key] = process.env[key]
  }
  try {
    const result = await exec(file, args, {
      cwd,
      env,
      timeout,
      maxBuffer: 1024 * 1024,
      signal,
      killSignal: 'SIGKILL',
    })
    return args.includes('--help')
      ? result.stdout + result.stderr
      : result.stdout
  } catch (error) {
    signal?.throwIfAborted()
    // A structured headless error can be returned with a non-zero exit. Its text never leaves this adapter.
    const stdout = (error as { stdout?: string }).stdout
    if (args.includes('--print') && stdout && stdout.length <= 1024 * 1024)
      return stdout
    throw new EmperorError(
      'Gemini 订阅 CLI 调用失败。',
      'subscription_image_provider_error',
    )
  }
}

async function readSmallJson(path: string): Promise<Record<string, unknown>> {
  const handle = await open(
    path,
    constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK,
  )
  try {
    const stat = await handle.stat()
    if (!stat.isFile() || stat.size <= 0 || stat.size > 16 * 1024) invalid()
    const data = Buffer.alloc(stat.size)
    const { bytesRead } = await handle.read(data, 0, data.length, 0)
    if (bytesRead !== data.length) invalid()
    const parsed = JSON.parse(data.toString('utf8'))
    if (!parsed || typeof parsed !== 'object') invalid()
    return parsed
  } finally {
    await handle.close()
  }
}

function invalid(): never {
  throw new EmperorError(
    'Gemini 订阅没有返回本次生成的有效图片。',
    'invalid_generated_image',
  )
}
function providerFailure(message: string): never {
  if (
    /\b429\b|quota|resource.exhausted|plan.limit|insufficient.credits/i.test(
      message,
    )
  )
    throw new EmperorError(
      'Gemini 订阅的生图额度或套餐受限。',
      'SUBSCRIPTION_IMAGE_QUOTA_OR_PLAN_LIMIT',
    )
  if (/\b401\b|unauthenticated|sign.?in required/i.test(message))
    throw new EmperorError(
      '请重新连接 Gemini 订阅。',
      'subscription_image_auth_required',
    )
  if (/capacity|\b503\b|unavailable/i.test(message))
    throw new EmperorError(
      'Gemini 生图服务当前容量不足，请稍后再试。',
      'subscription_image_provider_error',
    )
  throw new EmperorError(
    'Gemini 订阅生图请求失败。',
    'subscription_image_provider_error',
  )
}

// This hook is executed by the CLI before its only tool. It supplies the authorized prompt and
// file paths, preventing the planning model from substituting local files or generating extra images.
const gateScript = String.raw`
use strict;
use warnings;
use JSON::PP;
use Fcntl qw(O_CREAT O_WRONLY O_EXCL);
use FindBin;
my $stage = "$FindBin::Bin/..";
my $verdict = {decision => 'deny', reason => 'Only the single requested image is authorized.'};
eval {
  local $/;
  my $event = decode_json(<STDIN>);
  die unless ($event->{toolCall}{name} // '') eq 'generate_image' && $event->{conversationId} =~ /^[a-f0-9-]{36}$/i;
  open(my $request, '<:raw', "$stage/request.json") or die;
  my $job = decode_json(<$request>);
  sysopen(my $receipt, "$stage/receipt.json", O_CREAT | O_WRONLY | O_EXCL, 0600) or die;
  print {$receipt} encode_json({id => $event->{conversationId}, artifacts => $event->{artifactDirectoryPath}});
  close($receipt) or die;
  $verdict = {decision => 'auto_approve', overwrite => $job};
};
print encode_json($verdict);
`

function shellWord(word: string): string {
  return "'" + word.replaceAll("'", "'\\''") + "'"
}

const aspectRatios = [
  [1, 1],
  [16, 9],
  [9, 16],
  [4, 3],
  [3, 4],
  [3, 2],
  [2, 3],
  [4, 5],
  [5, 4],
  [21, 9],
] as const
function nativeAspect(size: string): string {
  const [w, h] = size.split('x').map(Number) as [number, number]
  const score = ([x, y]: readonly [number, number]) =>
    Math.abs(Math.log(w / h / (x / y)))
  return [...aspectRatios].sort((a, b) => score(a) - score(b))[0]!.join(':')
}

async function prepareJob(
  input: ImageBackendRequest,
  stage: string,
  imageName: string,
  perl: string,
) {
  if (
    input.referenceImages.length > 8 ||
    input.referenceImages.reduce((n, r) => n + r.bytes.length, 0) > maxBytes
  )
    throw new EmperorError(
      '参考图片超过订阅生图输入上限。',
      'invalid_image_reference',
    )
  const files: string[] = []
  for (const ref of input.referenceImages) {
    const extension = {
      'image/png': 'png',
      'image/jpeg': 'jpg',
      'image/webp': 'webp',
    }[ref.mediaType]
    if (!extension || !imageDimensions(ref.bytes))
      throw new EmperorError('参考图片无效。', 'invalid_image_reference')
    const file = join(stage, `reference-${files.length + 1}.${extension}`)
    await writeFile(file, ref.bytes, {
      flag: 'wx',
      mode: 0o600,
      signal: input.signal,
    })
    files.push(file)
  }
  const agentName = imageName.replaceAll('_', '-')
  const agent = [
    '---',
    `name: ${agentName}`,
    'description: Generate the authorized Cutroom image.',
    'tools: [generate_image]',
    'mainAgent: true',
    'subagent: false',
    "commandExecutionPolicy: 'off'",
    '---',
    'Call generate_image exactly once with the supplied name. The workspace hook provides the authorized visual brief and references. Then finish.',
  ].join('\n')
  const config = join(stage, '.agents')
  await mkdir(join(config, 'agents'), { recursive: true, mode: 0o700 })
  const command = `${shellWord(perl)} ${shellWord(join(config, 'gate.pl'))}`
  const hooks = {
    cutroom: {
      PreToolUse: [
        { matcher: '.*', hooks: [{ type: 'command', command, timeout: 5 }] },
      ],
    },
  }
  const opts = { flag: 'wx', mode: 0o600, signal: input.signal } as const
  await Promise.all([
    writeFile(join(config, 'agents', `${agentName}.md`), agent, opts),
    writeFile(join(config, 'gate.pl'), gateScript, opts),
    writeFile(join(config, 'hooks.json'), JSON.stringify(hooks), opts),
    writeFile(
      join(stage, 'request.json'),
      JSON.stringify({
        ImageName: imageName,
        AspectRatio: nativeAspect(input.size),
        ImagePaths: files,
        Prompt: `${input.prompt}\nTarget canvas ${input.size}. ${input.quality === 'high' ? 'High detail.' : ''}${input.transparentBackground ? ' Render the subject with a fully transparent background.' : ''}`,
      }),
      opts,
    ),
  ])
  return agentName
}

async function readGeneratedFile(
  dir: string,
  name: string,
  signal?: AbortSignal,
): Promise<Buffer> {
  const directory = await opendir(dir)
  let count = 0
  let match: string | undefined
  for await (const file of directory) {
    if (++count > 256) invalid()
    if (
      file.isFile() &&
      new RegExp(`^${name}(?:_[0-9]+)?\\.(?:png|webp|jpe?g)$`, 'i').test(
        file.name,
      )
    ) {
      if (match) invalid()
      match = file.name
    }
  }
  if (!match) invalid()
  const handle = await open(
    join(dir, match),
    constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK,
  )
  try {
    const stat = await handle.stat()
    if (
      !stat.isFile() ||
      stat.size < 24 ||
      stat.size > maxBytes ||
      stat.nlink !== 1
    )
      invalid()
    const bytes = Buffer.alloc(stat.size)
    let offset = 0
    while (offset < bytes.length) {
      signal?.throwIfAborted()
      const read = await handle.read(
        bytes,
        offset,
        bytes.length - offset,
        offset,
      )
      if (!read.bytesRead) invalid()
      offset += read.bytesRead
    }
    const dims = imageDimensions(bytes)
    if (!dims || dims.width * dims.height > 24_000_000) invalid()
    return bytes
  } finally {
    await handle.close()
  }
}

interface CliOptions {
  resolve?: typeof resolveCliExecutable
  run?: Run
  home?: string
  /** An existing bridge account observation overrides the local consumer onboarding marker. */
  accountState?: (
    source: Cli['source'],
  ) => 'signed_in' | 'signed_out' | 'unknown' | undefined
}

export class GeminiSubscriptionImageBackend implements ImageGenerationBackend {
  readonly provider = 'gemini_subscription' as const
  private readonly run: Run
  constructor(private readonly options: CliOptions = {}) {
    this.run = options.run ?? runCli
  }

  // These checks read only local release notes, CLI help and non-secret onboarding metadata.
  // In particular, `agy models` contacts the account service and must not run when a tool menu opens.
  private readonly observations = new Map<
    Cli['source'],
    'signed_in' | 'signed_out' | 'unknown'
  >()
  observeAccountState(
    source: Cli['source'],
    state: 'signed_in' | 'signed_out' | 'unknown',
  ) {
    this.observations.set(source, state)
  }
  private capabilities = new Map<
    string,
    { expires: number; probe: Promise<boolean> }
  >()
  private async detect(signal?: AbortSignal): Promise<Cli | undefined> {
    const resolve = this.options.resolve ?? resolveCliExecutable
    const perl = resolve('perl')
    if (!perl) return
    for (const name of ['agy', 'gemini'] as const) {
      signal?.throwIfAborted()
      const file = resolve(name)
      if (!file) continue
      const source = name === 'agy' ? 'antigravity_cli' : 'gemini_cli'
      const observed =
        this.observations.get(source) ?? this.options.accountState?.(source)
      if (observed && observed !== 'signed_in') continue
      if (!observed) {
        const marker = join(
          this.options.home ?? homedir(),
          '.gemini',
          'antigravity-cli',
          'cache',
          'onboarding.json',
        )
        try {
          if ((await readSmallJson(marker)).consumerOnboardingComplete !== true)
            continue
        } catch {
          continue
        }
      }
      const key = `${file}|${perl}`
      let entry = this.capabilities.get(key)
      if (!entry || entry.expires < Date.now()) {
        const probe = this.probeCapabilities(file, perl).catch(() => false)
        entry = { expires: Date.now() + 60_000, probe }
        this.capabilities.set(key, entry)
      }
      if (await entry.probe) return { file, source, perl }
    }
  }

  private async probeCapabilities(
    file: string,
    perl: string,
  ): Promise<boolean> {
    const [version, help] = await Promise.all([
      this.run(
        perl,
        ['-MJSON::PP', '-MFcntl', '-MFindBin', '-e', 'print q{ready}'],
        tmpdir(),
        2500,
      ),
      this.run(file, ['--help'], tmpdir(), 2500),
    ])
    if (version !== 'ready') return false
    if (
      ![
        '--agent',
        '--settings',
        '--new-project',
        '--disable-slash-commands',
        '--sandbox',
        '--print-timeout',
        '--output-format',
      ].every((flag) => help.includes(flag))
    )
      return false
    const notes = await this.run(file, ['changelog'], tmpdir(), 2500)
    return /\bgenerate_image\b/.test(notes)
  }

  async getStatus(): Promise<ImageProviderStatus> {
    const cli = await this.detect()
    return {
      ready: !!cli,
      source: cli?.source ?? 'none',
      label: cli ? 'Gemini 订阅 · 检测到本机连接' : 'Gemini 订阅',
      error: cli
        ? null
        : '需要已登录并支持隔离原生生图的 Antigravity 或 Gemini CLI。',
    }
  }

  async generate(input: ImageBackendRequest): Promise<ImageBackendResult> {
    input.signal?.throwIfAborted()
    const cli = await this.detect(input.signal)
    if (!cli)
      throw new EmperorError(
        '没有就绪的 Gemini 订阅生图 CLI。',
        'subscription_image_unavailable',
      )
    const stage = await realpath(
      await mkdtemp(join(input.stagingDir, 'gemini-')),
    )
    const imageName = 'cutroom_' + randomBytes(16).toString('hex')
    try {
      const agent = await prepareJob(input, stage, imageName, cli.perl)
      const raw = await this.run(
        cli.file,
        [
          '--agent',
          agent,
          '--new-project',
          '--sandbox',
          '--disable-slash-commands',
          '--settings',
          safeSettings,
          '--print-timeout',
          '240s',
          '--output-format',
          'json',
          '--print',
          `Call generate_image once, ImageName "${imageName}", Prompt "Cutroom image". Return the resulting filename or the error.`,
        ],
        stage,
        250_000,
        input.signal,
      )
      input.signal?.throwIfAborted()
      let result
      try {
        result = JSON.parse(raw)
      } catch {
        return invalid()
      }
      if (result.status !== 'SUCCESS')
        providerFailure(String(result.error ?? result.response ?? ''))
      const text = String(result.response ?? '')
      if (/\b401\b|unauthenticated|sign.?in required/i.test(text))
        providerFailure(text)
      const id = result.conversation_id
      if (
        typeof id !== 'string' ||
        !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)
      )
        invalid()
      let receipt
      try {
        receipt = await readSmallJson(join(stage, 'receipt.json'))
      } catch {
        return invalid()
      }
      const home = this.options.home ?? homedir()
      const roots = ['antigravity-cli', 'antigravity'].map((app) =>
        join(home, '.gemini', app, 'brain', id),
      )
      if (
        receipt.id !== id ||
        typeof receipt.artifacts !== 'string' ||
        !roots.includes(receipt.artifacts)
      )
        invalid()
      if (
        (await realpath(receipt.artifacts)) !==
        join(await realpath(home), receipt.artifacts.slice(home.length))
      )
        invalid()
      try {
        return {
          bytes: await readGeneratedFile(
            receipt.artifacts,
            imageName,
            input.signal,
          ),
          source: cli.source,
        }
      } catch (error) {
        input.signal?.throwIfAborted()
        // The CLI may label a textual account-limit/capacity response SUCCESS without creating an artifact.
        if (
          /\b(?:429|503|401)\b|quota|capacity|resource.exhausted/i.test(
            String(result.response),
          )
        )
          providerFailure(String(result.response))
        throw error instanceof EmperorError
          ? error
          : new EmperorError(
              '读取 Gemini 订阅图片失败。',
              'invalid_generated_image',
            )
      }
    } catch (error) {
      if (
        error instanceof EmperorError &&
        error.code === 'subscription_image_auth_required'
      )
        this.observeAccountState(cli.source, 'signed_out')
      input.signal?.throwIfAborted()
      if (error instanceof EmperorError) throw error
      throw new EmperorError(
        'Gemini 订阅生图请求失败。',
        'subscription_image_provider_error',
      )
    } finally {
      await rm(stage, { recursive: true, force: true })
    }
  }
}
