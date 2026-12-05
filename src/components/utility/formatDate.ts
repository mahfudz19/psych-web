import i18n from "../../i18n";

function formatDate(
  date?: string | null,
  options?: Intl.DateTimeFormatOptions & { noTime?: boolean },
) {
  const language = i18n.language;
  if (!date) return "-";
  const { noTime, ...dateTimeOptions } = options ?? {};

  return new Date(date).toLocaleDateString(
    language?.toLowerCase().startsWith("en") ? "en-US" : "id-ID",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
      ...(noTime
        ? {}
        : {
            hour: "2-digit",
            minute: "2-digit",
          }),
      ...dateTimeOptions,
    },
  );
}

export default formatDate;
