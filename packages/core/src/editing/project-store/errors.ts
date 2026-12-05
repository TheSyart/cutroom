import { EmperorError } from '../../errors'

export function error(message: string, code: string): never {
  throw new EmperorError(message, code)
}
