export const getReminderTypes = () => [
  { value: "due_soon", label: "Due Soon (24 hours)", days: 1 },
  { value: "due_today", label: "Due Today", days: 0 },
  { value: "overdue", label: "Overdue", days: -1 },
  { value: "custom", label: "Custom Date" },
];

export const calculateReminderTime = (dueDate: Date, reminderType: string) => {
  const date = new Date(dueDate);
  switch (reminderType) {
    case "due_soon":
      date.setDate(date.getDate() - 1);
      date.setHours(9, 0, 0, 0);
      break;
    case "due_today":
      date.setHours(6, 0, 0, 0);
      break;
    case "overdue":
      date.setHours(date.getHours() + 1);
      break;
  }
  return date;
};

export const getReminderMessage = (task: any, reminderType: string): string => {
  const taskTitle = task.title;
  const daysLeft = Math.ceil((new Date(task.due_date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
  
  switch (reminderType) {
    case "due_soon":
      return `Task "${taskTitle}" is due tomorrow`;
    case "due_today":
      return `Task "${taskTitle}" is due today`;
    case "overdue":
      return `Task "${taskTitle}" is ${Math.abs(daysLeft)} days overdue`;
    default:
      return `Reminder: "${taskTitle}"`;
  }
};
