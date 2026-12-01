/**
 * General success message keys
 *
 * Usage in service:
 *   return { message: GENERAL_SUCCESS.DELETED };
 *   return { message: GENERAL_SUCCESS.UPDATED };
 *
 * For noContent (204):
 *   @HttpCode(HttpStatus.NO_CONTENT)
 *   async deleteItem() {
 *     await this.repo.delete(id);
 *     // No return needed, interceptor will use GENERAL_SUCCESS.NO_CONTENT
 *   }
 *
 * Frontend i18n:
 *   t(response.message) -> t('General.Deleted') -> 'Xóa thành công'
 */
export const GENERAL_SUCCESS = {
  OK: 'General.Ok',
  CREATED: 'General.Created',
  UPDATED: 'General.Updated',
  DELETED: 'General.Deleted',
  NO_CONTENT: 'General.NoContent',
} as const;

export type GeneralSuccessKey = keyof typeof GENERAL_SUCCESS;
