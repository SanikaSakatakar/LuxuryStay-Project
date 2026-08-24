import api from "./api";

export async function askChatbot(message) {
  const { data } = await api.post("/chatbot/ask", { message });
  return data;
}
