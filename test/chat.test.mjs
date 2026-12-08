import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanChat, chatLimiter, CHAT_MAX } from '../web/js/net/chat-rules.js';

test('cleanChat: tira quebras, controles e espaços extras; corta no limite', () => {
  assert.equal(cleanChat('  oi\n\ttudo   bem?  '), 'oi tudo bem?');
  assert.equal(cleanChat('a‮b​c'), 'a b c');
  assert.equal(cleanChat(null), '');
  assert.equal(cleanChat('x'.repeat(500)).length, CHAT_MAX);
  assert.equal(cleanChat('<b>oi</b>'), '<b>oi</b>'); // vira texto na tela, nunca HTML
});

test('chatLimiter: no máximo 5 mensagens a cada 5 s por pessoa', () => {
  const ok = chatLimiter(5, 5000);
  for (let i = 0; i < 5; i++) assert.ok(ok('bia', 1000 + i));
  assert.equal(ok('bia', 1010), false);
  assert.ok(ok('caio', 1010)); // cada um tem a sua cota
  assert.ok(ok('bia', 7000));  // passou a janela
});
