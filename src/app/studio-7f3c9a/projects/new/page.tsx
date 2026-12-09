'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { ProjectForm } from '../../../../components/admin/ProjectForm';
import { useCreateProject, useUpdateProject } from '../../../../services/projectsService';
import type { Project } from '../../../../types/project';

export default function NewProjectPage() {
  const createProject = useCreateProject();
  const updateProject = useUpdateProject();
  const [createdProject, setCreatedProject] = useState<Project | undefined>(undefined);

  return (
    <div style={{ background: 'var(--bg)', color: 'var(--text)', minHeight: '100vh' }}>
      <ProjectForm
        project={createdProject}
        saving={createProject.isPending || updateProject.isPending}
        onSave={async (data) => {
          const saved = createdProject
            ? await updateProject.mutateAsync({ id: createdProject.id, ...data })
            : await createProject.mutateAsync(data);
          setCreatedProject(saved);
          if (typeof window !== 'undefined' && saved.slug) {
            window.history.replaceState(null, '', `/studio-7f3c9a/projects/${saved.slug}/edit`);
          }
          toast.success('Saved');
        }}
      />
    </div>
  );
}
