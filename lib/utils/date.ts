// lib/utils/date.ts
import dayjs from "dayjs";

export function formatMySQLDate(date: Date = new Date()): string {
  return dayjs(date).format("YYYY-MM-DD HH:mm:ss");
}

export function getCurrentMySQLDate(): string {
  return dayjs().format("YYYY-MM-DD HH:mm:ss");
}

// Types pour dueDate
export type DueDateInfo =
  | { formatted: string; isPassed: boolean }
  | "Non définie";

// Fonction utilitaire pour formater la date avec heure et minute
export const formatDateTime = (dateString: string): string => {
  if (!dateString) return "N/A";
  const date = new Date(dateString);
  return date.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

// Fonction pour formater uniquement la date (sans heure)
export const formatDate = (dateString: string): string => {
  if (!dateString) return "N/A";
  const date = new Date(dateString);
  return date.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

// Fonction pour formater l'échéance avec heure
export const formatDueDate = (dateString: string): DueDateInfo => {
  if (!dateString) return "Non définie";
  const date = new Date(dateString);
  const today = new Date();
  const isPassed = date < today;

  return {
    formatted: date.toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }),
    isPassed,
  };
};

// Fonction pour obtenir le temps relatif
export const getRelativeTime = (dateString: string): string => {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));

  if (diffMins < 1) return "à l'instant";
  if (diffMins < 60)
    return `il y a ${diffMins} minute${diffMins > 1 ? "s" : ""}`;
  if (diffHours < 24)
    return `il y a ${diffHours} heure${diffHours > 1 ? "s" : ""}`;
  return formatDate(dateString);
};

// Fonction pour calculer l'écart entre deux dates
export const getDateDiff = (
  startDate: string | undefined,
  endDate: string | undefined,
): number | null => {
  if (!startDate || !endDate) return null;
  const start = new Date(startDate);
  const end = new Date(endDate);
  const diffTime = end.getTime() - start.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
};

// Fonction pour obtenir une différence détaillée entre deux dates (avec heures et minutes)
export const getDateDiffDetailed = (
  startDate: string | undefined | null,
  endDate: string | undefined | null,
): string | null => {
  if (!startDate || !endDate) return null;

  const start = new Date(startDate);
  const end = new Date(endDate);
  const diffMs = end.getTime() - start.getTime();

  if (diffMs === 0) return "le même jour";

  const isLate = diffMs > 0;
  const absDiffMs = Math.abs(diffMs);

  const days = Math.floor(absDiffMs / (1000 * 60 * 60 * 24));
  const hours = Math.floor(
    (absDiffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60),
  );
  const minutes = Math.floor((absDiffMs % (1000 * 60 * 60)) / (1000 * 60));

  if (days >= 1) {
    if (hours > 0 || minutes > 0) {
      return isLate
        ? `${days}j ${hours}h de retard`
        : `${days}j ${hours}h en avance`;
    }
    return isLate ? `${days}j de retard` : `${days}j en avance`;
  }

  if (hours >= 1) {
    if (minutes > 0) {
      return isLate
        ? `${hours}h ${minutes}min de retard`
        : `${hours}h ${minutes}min en avance`;
    }
    return isLate ? `${hours}h de retard` : `${hours}h en avance`;
  }

  if (minutes >= 1) {
    return isLate ? `${minutes}min de retard` : `${minutes}min en avance`;
  }

  return isLate ? "quelques secondes de retard" : "quelques secondes en avance";
};

// Fonction pour obtenir le délai entre création et échéance
export const getCreationToDueDateDiff = (
  createdAt: string | undefined,
  dueDate: string | undefined,
): string | null => {
  if (!createdAt || !dueDate) return null;

  const created = new Date(createdAt);
  const due = new Date(dueDate);
  const diffMs = due.getTime() - created.getTime();

  if (diffMs < 0) {
    const absDiffMs = Math.abs(diffMs);
    const days = Math.floor(absDiffMs / (1000 * 60 * 60 * 24));
    const hours = Math.floor(
      (absDiffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60),
    );

    if (days >= 1) {
      return hours > 0
        ? `Échéance dépassée de ${days}j ${hours}h`
        : `Échéance dépassée de ${days}j`;
    }
    if (hours >= 1) {
      return `Échéance dépassée de ${hours}h`;
    }
    return "Échéance dépassée";
  }

  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

  if (days >= 1) {
    return hours > 0 ? `Délai de ${days}j ${hours}h` : `Délai de ${days}j`;
  }
  if (hours >= 1) {
    return `Délai de ${hours}h`;
  }
  return "Délai de quelques heures";
};

// Format log datetime
export const formatLogDateTime = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
};

// Fonction pour obtenir une différence détaillée entre deux dates (avec secondes, minutes, heures, jours, mois)
export const getDateTimeDiffDetailed = (
  startDate: string | undefined | null,
  endDate: string | undefined | null,
): string | null => {
  if (!startDate || !endDate) return null;

  const start = new Date(startDate);
  const end = new Date(endDate);
  const diffMs = end.getTime() - start.getTime();

  if (diffMs === 0) return "à la même date et heure";

  const isLate = diffMs > 0;
  const absDiffMs = Math.abs(diffMs);

  const months = Math.floor(absDiffMs / (1000 * 60 * 60 * 24 * 30));
  const days = Math.floor(absDiffMs / (1000 * 60 * 60 * 24));
  const hours = Math.floor(
    (absDiffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60),
  );
  const minutes = Math.floor((absDiffMs % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((absDiffMs % (1000 * 60)) / 1000);

  if (months >= 1) {
    const remainingDays = days % 30;
    if (remainingDays > 0) {
      return isLate
        ? `${months} mois ${remainingDays} jour${remainingDays > 1 ? "s" : ""} plus tard`
        : `${months} mois ${remainingDays} jour${remainingDays > 1 ? "s" : ""} plus tôt`;
    }
    return isLate ? `${months} mois plus tard` : `${months} mois plus tôt`;
  }

  if (days >= 1) {
    if (hours > 0) {
      return isLate
        ? `${days}j ${hours}h plus tard`
        : `${days}j ${hours}h plus tôt`;
    }
    return isLate
      ? `${days} jour${days > 1 ? "s" : ""} plus tard`
      : `${days} jour${days > 1 ? "s" : ""} plus tôt`;
  }

  if (hours >= 1) {
    if (minutes > 0) {
      return isLate
        ? `${hours}h ${minutes}min plus tard`
        : `${hours}h ${minutes}min plus tôt`;
    }
    return isLate
      ? `${hours} heure${hours > 1 ? "s" : ""} plus tard`
      : `${hours} heure${hours > 1 ? "s" : ""} plus tôt`;
  }

  if (minutes >= 1) {
    if (seconds > 0) {
      return isLate
        ? `${minutes}min ${seconds}s plus tard`
        : `${minutes}min ${seconds}s plus tôt`;
    }
    return isLate
      ? `${minutes} minute${minutes > 1 ? "s" : ""} plus tard`
      : `${minutes} minute${minutes > 1 ? "s" : ""} plus tôt`;
  }

  return isLate
    ? `${seconds} seconde${seconds > 1 ? "s" : ""} plus tard`
    : `${seconds} seconde${seconds > 1 ? "s" : ""} plus tôt`;
};
