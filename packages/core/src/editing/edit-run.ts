import { DeliveryAdoptMixin } from './precision/delivery-adopt'
import type { EditRunOptions } from './precision/run-record'

/**
 * Composes the precision edit run from focused subclasses. State and locking
 * live in EditRunBase; each layer owns one phase of the run lifecycle.
 * The public surface is unchanged for callers.
 */
export class EditRunService extends DeliveryAdoptMixin {
  constructor(options: EditRunOptions) {
    super(options)
  }
}

export type { SourceNotesSummary } from './precision/analysis-ledger'
export {
  draftDeliverySchema,
  editTreatmentSchema,
  managedEditingInstructions,
} from './precision/run-record'
export type {
  EditTreatment,
  EditRecipient,
  DraftDelivery,
  EditRunAction,
  EditRunMode,
  EditDraftStage,
  AdoptedFilm,
  EditRunStatus,
  EditRunOptions,
} from './precision/run-record'
