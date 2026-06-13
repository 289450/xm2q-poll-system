export function cn(...classes: (string | undefined | false | null)[]) {
  return classes.filter(Boolean).join(" ");
}

export function formatDate(date: Date | null | undefined): string {
  if (!date) return "未设置";
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function getTimeRemaining(endTime: Date | null | undefined): string {
  if (!endTime) return "";
  const now = new Date();
  const diff = endTime.getTime() - now.getTime();
  if (diff <= 0) return "已结束";
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  if (days > 0) return `${days}天${hours}小时`;
  if (hours > 0) return `${hours}小时${minutes}分钟`;
  return `${minutes}分钟`;
}

export function getTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    single: "单选题",
    multi: "多选题",
    open: "开放式",
  };
  return labels[type] || type;
}

export function getTypeColor(type: string): string {
  const colors: Record<string, string> = {
    single: "bg-blue-100 text-blue-700",
    multi: "bg-purple-100 text-purple-700",
    open: "bg-green-100 text-green-700",
  };
  return colors[type] || "bg-gray-100 text-gray-700";
}
