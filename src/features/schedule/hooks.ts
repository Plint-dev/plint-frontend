import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { scheduleApi } from '@/features/schedule/api';

import type { CalendarParams, EventRequest } from '@/features/schedule/types';

export const scheduleKeys = {
  all: ['schedule'] as const,
  calendars: (projectId: number) =>
    [...scheduleKeys.all, 'calendar', projectId] as const,
  calendar: (projectId: number, params: CalendarParams) =>
    [...scheduleKeys.calendars(projectId), params] as const,
};

// CAL-01. 달 · 기간을 옮기는 동안 이전 캘린더를 보여 줌
export const useCalendar = (
  projectId: number | undefined,
  params: CalendarParams,
) =>
  useQuery({
    queryKey: scheduleKeys.calendar(projectId ?? 0, params),
    queryFn: () => scheduleApi.getCalendar(projectId ?? 0, params),
    enabled: projectId !== undefined,
    placeholderData: keepPreviousData,
  });

// CAL-02 · 03 · 04. 끝나면 그 프로젝트 캘린더를 다시 받음 (실패해도: 남이 지웠을 수 있음)
export const useScheduleMutations = (projectId: number | undefined) => {
  const queryClient = useQueryClient();
  const refresh = () =>
    queryClient.invalidateQueries({
      queryKey: scheduleKeys.calendars(projectId ?? 0),
    });

  const createEvent = useMutation({
    mutationFn: (body: EventRequest) =>
      scheduleApi.createEvent(projectId ?? 0, body),
    onSettled: refresh,
  });
  const updateEvent = useMutation({
    mutationFn: ({ eventId, body }: { eventId: number; body: EventRequest }) =>
      scheduleApi.updateEvent(eventId, body),
    onSettled: refresh,
  });
  const deleteEvent = useMutation({
    mutationFn: scheduleApi.deleteEvent,
    onSettled: refresh,
  });

  return { createEvent, updateEvent, deleteEvent };
};
