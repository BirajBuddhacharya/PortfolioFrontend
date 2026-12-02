'use client';

import { useRouter } from 'next/navigation';
import { ProjectForm } from '../../../../components/admin/ProjectForm';
import { useCreateProject } from '../../../../services/projectsService';

export default function NewProjectPage() {
  const router = useRouter();
  const createProject = useCreateProject();

  return (
    <div style={{ background: '#09090B', color: '#EDEDEF', minHeight: '100vh' }}>
      <main className="mx-auto max-w-[1080px] px-7 pb-12">
        <ProjectForm
          saving={createProject.isPending}
          onSave={async (data) => {
            await createProject.mutateAsync(data);
            router.push('/studio-7f3c9a/projects');
          }}
        />
      </main>
    </div>
  );
}
