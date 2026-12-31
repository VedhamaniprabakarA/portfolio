export const DEFAULT_CATEGORIES = [
  'Career & Job Search',
  'Technical Learning',
  'AI/ML Projects',
  'Personal Projects',
  'Financial Planning',
  'Family',
  'Health & Fitness',
  'Business & Entrepreneurship',
  'Daily Tasks',
  'Long-Term Goals',
];

export const TASK_PRIORITIES = ['Critical', 'High', 'Medium', 'Low'];

export const TASK_STATUSES = [
  'Not Started',
  'In Progress',
  'Completed',
  'On Hold',
];

export const GOAL_STATUSES = [
  'Not Started',
  'In Progress',
  'Completed',
  'On Hold',
  'At Risk',
];

export const SPREADSHEET_NAME = 'Vedhamani_2027_Personal_Planner';

export const SHEETS = {
  TASKS: 'Tasks',
  GOALS: 'Goals',
  ACTIVITY: 'Daily_Activity',
  SUMMARY: 'Monthly_Summary',
  CATEGORIES: 'Categories',
};

export const SHEET_HEADERS = {
  [SHEETS.TASKS]: [
    'Task_ID',
    'Title',
    'Description',
    'Category',
    'Priority',
    'Status',
    'Start_Date',
    'Due_Date',
    'Estimated_Hours',
    'Actual_Hours',
    'Progress',
    'Notes',
    'Created_At',
    'Updated_At',
  ],
  [SHEETS.GOALS]: [
    'Goal_ID',
    'Goal_Title',
    'Description',
    'Category',
    'Target_Date',
    'Status',
    'Progress',
    'Notes',
    'Created_At',
    'Updated_At',
  ],
  [SHEETS.ACTIVITY]: [
    'Activity_ID',
    'Date',
    'Task_ID',
    'Activity',
    'Time_Spent',
    'Notes',
    'Created_At',
  ],
  [SHEETS.SUMMARY]: [
    'Month',
    'Total_Tasks',
    'Completed',
    'Pending',
    'In_Progress',
    'Overdue',
    'Completion_Percentage',
  ],
  [SHEETS.CATEGORIES]: ['Category_Name', 'Is_Default', 'Created_At'],
};

export const COOKIE_NAMES = {
  SESSION: 'vp_session',
  OAUTH_STATE: 'vp_oauth_state',
};

export const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours
export const OAUTH_STATE_TTL_SECONDS = 60 * 10; // 10 minutes
