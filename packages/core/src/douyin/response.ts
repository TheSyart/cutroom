import { z } from 'zod'

const messages = {
  missing: '未检测到本机抖音官方 CLI。',
  incompatible: '本机抖音 CLI 的版本或命令与所需能力不兼容。',
  changed: '抖音 CLI 已变更，请刷新连接后重新开始。',
  malformed: '抖音 CLI 返回了无法识别的结果。',
  unauthorized: '本机尚无可用的抖音授权，请在设置中扫码连接。',
  denied: '抖音拒绝了此次授权或查询权限。',
  expired: '抖音授权已过期，请重新连接。',
  unavailable: '当前作品不可读取。',
  network: '无法连接抖音服务，请检查网络后重试。',
  failed: '抖音 CLI 未能完成此操作。',
  busy: '另一个设置窗口正在连接抖音。',
  stale: '此次扫码流程已结束，请重新连接。',
  qr: '无法读取此次登录的二维码。',
  cancelled: '操作已取消。',
  install_failed: '抖音 CLI 安装或更新失败。',
  install_busy: '另一个抖音 CLI 安装任务正在进行。',
  install_unavailable: '当前环境不支持抖音 CLI 一键安装。',
  version_check_failed: '无法检查抖音 CLI 最新版本。',
} as const

export class DouyinCliError extends Error {
  constructor(readonly code: keyof typeof messages) {
    super(messages[code])
  }
  toSafe() {
    return { code: 'douyin_' + this.code, message: this.message }
  }
}

export const videoId = z
  .string()
  .regex(/^[1-9]\d{0,18}$/)
  .refine(inRange)
const time = z
  .string()
  .regex(/^(0|[1-9]\d{0,18})$/)
  .refine(inRange)
function inRange(s: string) {
  return s.length < 19 || (s.length === 19 && s <= '9223372036854775807')
}
export const pageInput = z
  .object({
    count: z.number().int().min(1).max(30).optional(),
    minTime: time.optional(),
    maxTime: time.optional(),
  })
  .strict()
  .refine(
    (p) =>
      !p.minTime ||
      !p.maxTime ||
      (time.safeParse(p.minTime).success &&
        time.safeParse(p.maxTime).success &&
        BigInt(p.minTime) < BigInt(p.maxTime)),
    '起始时间必须早于结束时间',
  )
export const textInput = z.object({ videoId }).strict()
export const loginInput = z.object({ loginId: z.string().uuid() }).strict()
export const logoutInput = z.object({ confirmed: z.literal(true) }).strict()

type Fields = Record<string, unknown>
export function fields(x: unknown): Fields {
  if (!x || typeof x !== 'object' || Array.isArray(x))
    throw new DouyinCliError('malformed')
  return x as Fields
}

function platformError(error: unknown, body: unknown): never {
  const obj = (error ?? {}) as Fields
  // Match known platform diagnostics internally. Never return arbitrary stderr,
  // raw response bodies, account identifiers, credentials or authorization URLs.
  const reason = [obj.code, obj.message, JSON.stringify(body)]
    .join(' ')
    .toLowerCase()
  if (/auth_expired|token_expired|expired_token/.test(reason))
    throw new DouyinCliError('expired')
  if (
    /auth_denied|scope_insufficient|permission denied|insufficient.scope|forbidden/.test(
      reason,
    )
  )
    throw new DouyinCliError('denied')
  if (/auth_required|credentials_missing|token_missing/.test(reason))
    throw new DouyinCliError('unauthorized')
  if (/auth_no_pending|auth_pending_conflict/.test(reason))
    throw new DouyinCliError('stale')
  if (/item_id not available/.test(reason))
    throw new DouyinCliError('unavailable')
  if (/network|timeout|timed out|dial tcp|connection refused|dns/.test(reason))
    throw new DouyinCliError('network')
  throw new DouyinCliError('failed')
}

export function result(stdout: string): Fields {
  let envelope: Fields
  try {
    envelope = fields(
      JSON.parse(stdout, (_key, value: unknown, ctx?: { source?: string }) => {
        if (
          typeof value === 'number' &&
          Number.isInteger(value) &&
          !Number.isSafeInteger(value)
        ) {
          if (!ctx?.source || !/^-?\d+$/.test(ctx.source))
            throw new DouyinCliError('malformed')
          return ctx.source
        }
        return value
      }),
    )
  } catch {
    throw new DouyinCliError('malformed')
  }
  if (envelope.ok === false) platformError(envelope.error, envelope.data)
  if (envelope.ok !== true) throw new DouyinCliError('malformed')
  return fields(envelope.data)
}

function businessBody(data: Fields) {
  let current = data
  for (let depth = 0; depth < 4; depth++) {
    for (const key of ['error_code', 'status_code', 'StatusCode', 'err_no']) {
      const code = current[key]
      if (code !== undefined && code !== 0 && code !== '0')
        platformError({}, current)
    }
    const base = current.BaseResp ?? current.base_resp
    if (base) {
      const header = fields(base)
      const code = header.StatusCode ?? header.status_code
      if (code !== undefined && code !== 0 && code !== '0')
        platformError({}, header)
    }
    const next = current.data ?? current.Data ?? current.body
    if (!next || typeof next !== 'object' || Array.isArray(next)) break
    current = fields(next)
  }
  return current
}

function decimal(value: unknown) {
  return typeof value === 'number' && Number.isSafeInteger(value)
    ? String(value)
    : value
}

export function pageResult(data: Fields, source: 'published' | 'favorites') {
  const body = businessBody(data)
  const list =
    body.VideoList ??
    body.ItemList ??
    body.AwemeList ??
    body.CollectList ??
    body.Items ??
    body.video_list ??
    body.item_list ??
    body.aweme_list ??
    body.items ??
    body.list
  if (!Array.isArray(list)) throw new DouyinCliError('malformed')
  const items = list.map((row) => {
    const entry = fields(row)
    const id = videoId.safeParse(
      decimal(
        entry.item_id ??
          entry.ItemId ??
          entry.ItemID ??
          entry.video_id ??
          entry.VideoId ??
          entry.aweme_id ??
          entry.AwemeId,
      ),
    )
    if (!id.success) throw new DouyinCliError('malformed')
    const title = entry.title ?? entry.Title ?? entry.desc ?? entry.Desc
    return { videoId: id.data, title: typeof title === 'string' ? title : null }
  })
  const cursor = body.Cursor ?? body.cursor
  const more = body.HasMore ?? body.has_more
  const next = cursor == null ? null : time.safeParse(decimal(cursor))
  if (next && !next.success) throw new DouyinCliError('malformed')
  const nextCursor = next?.data && next.data !== '0' ? next.data : null
  if ((more === true || more === 1 || more === '1') && !nextCursor)
    throw new DouyinCliError('malformed')
  return {
    source,
    items,
    nextCursor:
      more === false || more === 0 || more === '0' ? null : nextCursor,
  }
}

export function textResult(data: Fields, id: string) {
  const body = businessBody(data)
  const returnedId = decimal(body.item_id ?? body.ItemId ?? body.video_id)
  if (returnedId != null && returnedId !== id)
    throw new DouyinCliError('malformed')
  if (
    !('high_quality_text' in body || 'HighQualityText' in body) &&
    returnedId === undefined &&
    Object.keys(body).some(
      (key) =>
        ![
          'status_code',
          'StatusCode',
          'error_code',
          'err_no',
          'description',
          'log_id',
          'extra',
          'BaseResp',
          'base_resp',
        ].includes(key),
    )
  )
    throw new DouyinCliError('malformed')
  const text = body.high_quality_text ?? body.HighQualityText
  if (text != null && typeof text !== 'string')
    throw new DouyinCliError('malformed')
  return {
    videoId: id,
    text: typeof text === 'string' && text.trim() ? text : null,
  }
}
