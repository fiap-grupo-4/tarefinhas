import { appError, type ChoiceGroupRepository } from '@app/application';
import { fail, ok, type ChoiceGroup } from '@app/domain';
import { remoteError, type DbClient } from '../supabase';

// Raised by create_choice_group when the tasks cannot form a group.
const INVALID_GROUP_SQLSTATE = '22023';

export class SupabaseChoiceGroupRepository implements ChoiceGroupRepository {
  constructor(private readonly supabase: DbClient) {}

  async create(group: ChoiceGroup) {
    const { error } = await this.supabase.rpc('create_choice_group', {
      p_id: group.id,
      p_title: group.title,
      p_task_ids: group.taskIds,
    });
    if (!error) return ok(undefined);
    return fail(
      error.code === INVALID_GROUP_SQLSTATE
        ? appError('INVALID_CHOICE_GROUP', error.message)
        : remoteError(error),
    );
  }
}
