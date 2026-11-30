import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';

for (const recipient of ['owner@example.com', undefined, '   ']) {
  test(`order notification routing: ${JSON.stringify(recipient)}`, async () => {
    const sent = [];
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (url, options) => {
      if (String(url).startsWith('https://login.microsoftonline.com/')) {
        return Response.json({access_token:'mock-token'});
      }
      assert.equal(url, 'https://graph.microsoft.com/v1.0/users/orders%40example.com/sendMail');
      sent.push(JSON.parse(options.body).message);
      return new Response(null, {status:202});
    };
    const env = {
      SHOP_FROM:'orders@example.com', SHOP_NOTIFY_TO:recipient,
      MS_TENANT_ID:'mock-tenant', MS_CLIENT_ID:'mock-client', MS_CLIENT_SECRET:'mock-secret',
      DB: {
        prepare(sql) {
          return {bind(){return this;}, async first(){
            return sql.includes('SELECT stock') ? {stock:null,sold_out:0} : null;
          }, async run(){return {};}};
        },
        async batch(){return [{meta:{changes:1}}];},
      },
    };
    try {
      const response = await worker.fetch(new Request('https://shop.example/api/order', {
        method:'POST', headers:{'content-type':'application/json'},
        body:JSON.stringify({customer:'Test Customer',email:'buyer@example.com',
          address:'Test address',city:'Test city',state:'PR',zip:'00000',
          shipping:'local',items:[{name:'Test Bracelet',price:4}]}),
      }), env);
      assert.equal(response.status,200);
      assert.equal(sent.length,2);
      assert.equal(sent[0].toRecipients[0].emailAddress.address,recipient?.trim() || 'orders@example.com');
      assert.equal(sent[0].replyTo[0].emailAddress.address,'buyer@example.com');
      assert.equal(sent[1].toRecipients[0].emailAddress.address,'buyer@example.com');
      assert.ok(!sent[1].body.content.includes('owner@example.com'));
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
}
