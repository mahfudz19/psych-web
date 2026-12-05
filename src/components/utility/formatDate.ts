import i18n from "../../i18n";

function formatDate(
  date?: string | null,
  options?: Intl.DateTimeFormatOptions & { noTime: false },
) {
  const language = i18n.language;
  if (!date) return "-";

  return new Date(date).toLocaleDateString(
    language?.toLowerCase().startsWith("en") ? "en-US" : "id-ID",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
      ...(options?.noTime
        ? {}
        : {
            hour: "2-digit",
            minute: "2-digit",
          }),
      ...options,
    },
  );
}

export default formatDate;
