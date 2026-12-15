const DEFAULT_BASE_URL = "";

export function getApiBaseUrl() {
  const envBaseUrl = import.meta.env?.VITE_API_BASE_URL;
  return (envBaseUrl || DEFAULT_BASE_URL).replace(/\/$/, "");
}

export async function compressImage(file, options) {
  if (!file) {
    throw new Error("Vui lòng chọn một ảnh trước khi nén.");
  }

  const formData = new FormData();
  formData.append("image", file);
  formData.append("K", String(options.K));
  formData.append("df", String(options.df));
  formData.append("init_mode", options.init_mode);

  let response;
  try {
    response = await fetch(`${getApiBaseUrl()}/api/compress`, {
      method: "POST",
      body: formData,
    });
  } catch {
    throw new Error("Không thể kết nối tới dịch vụ nén ảnh.");
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const message =
      payload?.detail ||
      payload?.error ||
      `Dịch vụ nén trả về lỗi HTTP ${response.status}.`;
    throw new Error(message);
  }

  if (!payload) {
    throw new Error("Dịch vụ không trả về dữ liệu hợp lệ.");
  }

  return {
    ...payload,
    compressed_url:
      payload.compressed_url ||
      payload.output_url ||
      payload.compressedImageUrl ||
      payload.image_url ||
      null,
  };
}
