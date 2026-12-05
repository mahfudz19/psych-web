function formatDate(
  date?: string | null,
  language = "en",
  noTime = false,
  options?: Intl.DateTimeFormatOptions,
) {
  if (!date) return "-";

  return new Date(date).toLocaleDateString(
    language === "en" ? "en-US" : "id-ID",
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
      ...options,
    },
  );
}

export default formatDate;
