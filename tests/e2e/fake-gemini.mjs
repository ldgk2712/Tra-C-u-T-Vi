/**
 * Máy chủ giả lập Gemini cho kiểm thử: nói đúng giao thức SSE, không cần API key thật.
 * Căn cứ được lấy từ chính lá số trong prompt, cộng một căn cứ cố tình sai để thử phần đối chiếu.
 */
import { createServer } from 'node:http';

export const requests = [];
const port = Number(process.env.FAKE_GEMINI_PORT ?? 9090);

createServer((req, res) => {
  if (req.method === 'GET') { res.end(JSON.stringify(requests)); return; }
  let body = '';
  req.on('data', (c) => { body += c; });
  req.on('end', () => {
    const data = JSON.parse(body);
    const system = data.systemInstruction.parts.map((p) => p.text).join('');
    const question = data.contents.at(-1).parts[0].text;
    requests.push({ system, question });
    // Câu trả lời hỏng: mọi model đều bị loại, nhưng không nơi nào phải nghỉ nên không ảnh hưởng test chạy song song.
    if (question.includes('LOI-AI')) { res.writeHead(200, { 'Content-Type': 'text/event-stream' }); res.end(`data: ${JSON.stringify({ candidates: [{ content: { role: 'model', parts: [{ text: 'broken' }] }, finishReason: 'STOP' }] })}\r\n\r\n`); return; }

    if (system.includes('biên tập viên')) { res.writeHead(200, { 'Content-Type': 'text/event-stream' }); res.end(`data: ${JSON.stringify({ candidates: [{ content: { role: 'model', parts: [{ text: '{"tu_nhien":3,"ro_rang":3,"cu_the":3,"giong_dieu":3}' }] }, finishReason: 'STOP' }] })}\r\n\r\n`); return; }
    const [, main] = /## Cung Mệnh[^\n]*\nChính tinh: ([^\n]+)/.exec(system) ?? [];
    const star = (main ?? 'Vô Chính Diệu').split(',')[0].replace(/ \(.*/, '');
    const text = [
      '## Tóm lược\n\n', `Bài kiểm thử. Cung Mệnh có **${star}** `, `[[${star}|Mệnh]], thường được hiểu là điểm bắt đầu khi đọc lá số. `,
      'Một căn cứ cố tình sai [[Sao Không Có|Mệnh]] để thử phần đối chiếu.\n\n',
      '## Đại Vận hiện tại\n\n', 'Giai đoạn này có xu hướng đặt trọng tâm vào việc sắp xếp lại ưu tiên. Hãy bắt đầu từ một việc nhỏ và theo dõi trong vài tuần.\n\n',
      '## Gợi ý thực hành\n\n', '- Ghi lại ba quyết định gần nhất.\n- Trao đổi với người bạn tin cậy.\n',
    ];
    res.writeHead(200, { 'Content-Type': 'text/event-stream' });
    let i = 0;
    const tick = () => {
      if (i === text.length) { res.end(); return; }
      res.write(`data: ${JSON.stringify({ candidates: [{ content: { role: 'model', parts: [{ text: text[i++] }] } }] })}\r\n\r\n`);
      setTimeout(tick, 60);
    };
    tick();
  });
}).listen(port, () => console.log(`fake gemini: ${port}`));
