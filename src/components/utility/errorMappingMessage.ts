function errorMappingMessage(err: any, noCode = false) {
  if (noCode) {
    return (
      err?.response?.data?.message ||
      err?.data?.message ||
      err?.message ||
      "Login failed"
    );
  }
  return `error.${
    err?.data?.code ||
    err?.response?.data?.code ||
    err?.data?.code ||
    err?.message ||
    "Something Wrong!!"
  }`;
}

export default errorMappingMessage;
