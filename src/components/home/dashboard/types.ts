// 02f 홈 꺾은선 차트에 넣을 화면용 점 (서버 통계 DTO를 날짜 라벨 + 숫자로 바꾼 것)

export interface DayPoint {
  // 11/10
  date: string;
  // 월
  day: string;
}

export interface WeeklyIssuePoint extends DayPoint {
  count: number;
}

export interface ProjectIssuePoint extends DayPoint {
  created: number;
  resolved: number;
}
