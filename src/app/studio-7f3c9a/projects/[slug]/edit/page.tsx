'use client';

import { use, useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';
import { ProjectForm } from '../../../../../components/admin/ProjectForm';
import { ProjectFormSkeleton } from '../../../../../components/admin/ProjectFormSkeleton';
import { useProjectDetail, useUpdateProject } from '../../../../../services/projectsService';
import type { Project } from '../../../../../types/project';

const mono = 'var(--font-jetbrains-mono), monospace';

export default function EditProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const { data: project, isLoading, isError } = useProjectDetail(slug);
  const [loadedProject, setLoadedProject] = useState<Project | undefined>(undefined);
  const updateProject = useUpdateProject();

  useEffect(() => {
    if (project && !loadedProject) setLoadedProject(project);
  }, [project, loadedProject]);

  const activeProject = loadedProject ?? project;
  const notFound = !activeProject && (isError || !isLoading);

  return (
    <div style={{ background: 'var(--bg)', color: 'var(--text)', minHeight: '100vh' }}>
      {isLoading && !activeProject && (
        <main className="mx-auto max-w-[1080px] px-7 pb-12">
          <ProjectFormSkeleton />
        </main>
      )}

      {notFound && (
        <main className="mx-auto max-w-[1080px] px-7 pb-12">
          <div className="pt-12 flex flex-col gap-3">
            <p style={{ color: 'var(--dim)' }}>Project not found.</p>
            <Link
              href="/studio-7f3c9a/projects"
              className="inline-flex items-center gap-1.5"
              style={{ color: '#FF6B6B', fontFamily: mono, fontSize: 13 }}
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>back to projects</span>
            </Link>
          </div>
        </main>
      )}

      {activeProject && (
        <ProjectForm
          project={activeProject}
          saving={updateProject.isPending}
          onSave={async (data) => {
            const updated = await updateProject.mutateAsync({ id: activeProject.id, ...data });
            setLoadedProject(updated);
            if (typeof window !== 'undefined' && updated.slug) {
              window.history.replaceState(null, '', `/studio-7f3c9a/projects/${updated.slug}/edit`);
            }
            toast.success('Saved');
          }}
        />
      )}
    </div>
  );
}
