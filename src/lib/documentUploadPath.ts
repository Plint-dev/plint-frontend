// 첫 기획서를 올릴 주소. 기획서 없이 만든 프로젝트면 그 프로젝트에(?project=번호), 아니면 새 프로젝트로 올림
export const UPLOAD_PROJECT_PARAM = 'project';

export const documentUploadPath = (
  project: { projectId: number; latestVersion: string | null } | null,
) =>
  project && !project.latestVersion
    ? `/documents/upload?${UPLOAD_PROJECT_PARAM}=${project.projectId}`
    : '/documents/upload';
