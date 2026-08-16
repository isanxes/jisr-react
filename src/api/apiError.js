export function getApiErrorMessage(error) {
  const responseData = error?.response?.data;

  if (responseData?.errors) {
    const firstFieldErrors = Object.values(responseData.errors)[0];

    if (Array.isArray(firstFieldErrors) && firstFieldErrors.length > 0) {
      return firstFieldErrors[0];
    }
  }

  if (responseData?.message) {
    return responseData.message;
  }

  if (error?.code === "ECONNABORTED") {
    return "انتهت مهلة الاتصال بالخادم.";
  }

  if (!error?.response) {
    return "تعذر الاتصال بالخادم. تأكد أن الـ Backend يعمل وأن الرابط صحيح.";
  }

  return "حدث خطأ غير متوقع. حاول مرة أخرى.";
}