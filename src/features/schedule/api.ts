import { http } from '@/lib/axios';

import type {
  CalendarParams,
  CalendarResponse,
  EventIdResponse,
  EventRequest,
} from '@/features/schedule/types';

export const scheduleApi = {
  // CAL-01 캘린더 조회
  getCalendar: (projectId: number, params: CalendarParams) =>
    http.get<CalendarResponse>(`/projects/${projectId}/calendar`, { params }),
  // CAL-02 일정 추가
  createEvent: (projectId: number, body: EventRequest) =>
    http.post<EventIdResponse>(`/projects/${projectId}/events`, body),
  // CAL-03 일정 수정 (만든 사람만)
  updateEvent: (eventId: number, body: EventRequest) =>
    http.patch<EventIdResponse>(`/events/${eventId}`, body),
  // CAL-04 일정 삭제 (만든 사람만)
  deleteEvent: (eventId: number) => http.delete(`/events/${eventId}`),
};
