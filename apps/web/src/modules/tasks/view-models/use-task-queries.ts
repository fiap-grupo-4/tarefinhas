'use client';

import { useQuery } from '@tanstack/react-query';
import { queryKeys, unwrap, useAppQuery, useUseCases } from '@/shared';

export const taskKeys = {
  list: [...queryKeys.tasks, 'list'],
  detail: (taskId: string) => [...queryKeys.tasks, 'detail', taskId],
  categories: [...queryKeys.tasks, 'categories'],
};

export function useTaskList() {
  const useCases = useUseCases();
  return useAppQuery(taskKeys.list, () => useCases.tasks.listTasks.execute({}));
}

/**
 * A new task has no detail to read, so the query waits for an id. It always refetches on mount: a
 * form must start from the stored version, not from a cache left by an earlier visit.
 */
export function useTaskDetail(taskId: string | undefined) {
  const useCases = useUseCases();
  return useQuery({
    queryKey: taskKeys.detail(taskId ?? ''),
    queryFn: () => unwrap(useCases.tasks.getTask.execute({ taskId: taskId ?? '' })),
    enabled: taskId !== undefined,
    refetchOnMount: 'always',
  });
}

export function useTaskCategories() {
  const useCases = useUseCases();
  return useAppQuery(taskKeys.categories, () => useCases.tasks.listCategories.execute());
}

export function useFamilyChildren() {
  const useCases = useUseCases();
  return useAppQuery(queryKeys.children, () => useCases.children.listChildren.execute({}));
}

/** Archived children keep their tasks, so the list needs their names too. */
export function useAllFamilyChildren() {
  const useCases = useUseCases();
  return useAppQuery([...queryKeys.children, 'including-archived'], () =>
    useCases.children.listChildren.execute({ includeArchived: true }),
  );
}
