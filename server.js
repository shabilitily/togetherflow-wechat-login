import http from 'node:http';
import crypto from 'node:crypto';

const port = Number(process.env.PORT || 8787);
const appId = process.env.WECHAT_APP_ID;
const appSecret = process.env.WECHAT_APP_SECRET;
const tokenSecret = process.env.TOKEN_SECRET || crypto.randomBytes(32).toString('hex');

function json(res, status, body) {
  res.writeHead(status, {'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*'});
  res.end(JSON.stringify(body));
}

function sign(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const mac = crypto.createHmac('sha256', tokenSecret).update(body).digest('base64url');
  return `${body}.${mac}`;
}

async function exchangeCode(code) {
  const url = new URL('https://api.weixin.qq.com/sns/oauth2/access_token');
  url.search = new URLSearchParams({appid: appId, secret: appSecret, code, grant_type: 'authorization_code'});
  const response = await fetch(url);
  const data = await response.json();
  if (!response.ok || data.errcode || !data.openid) throw new Error(data.errmsg || '微信授权失败');
  return data;
}

async function getUserInfo(accessToken, openid) {
  const url = new URL('https://api.weixin.qq.com/sns/userinfo');
  url.search = new URLSearchParams({access_token: accessToken, openid, lang: 'zh_CN'});
  const response = await fetch(url);
  const data = await response.json();
  if (data.errcode) return {openid};
  return {openid: data.openid, nickname: data.nickname || '微信用户', avatar: data.headimgurl || null};
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') { res.writeHead(204, {'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type'}); return res.end(); }
  if (req.method === 'GET' && req.url === '/health') return json(res, 200, {ok: true, service: 'togetherflow-wechat-login'});
  if (req.method !== 'POST' || req.url !== '/api/auth/wechat/login') return json(res, 404, {error: 'not_found'});
  if (!appId || !appSecret) return json(res, 500, {error: 'server_not_configured'});
  let raw = '';
  req.on('data', chunk => { raw += chunk; if (raw.length > 10000) req.destroy(); });
  req.on('end', async () => {
    try {
      const {code} = JSON.parse(raw || '{}');
      if (!code) return json(res, 400, {error: 'missing_code'});
      const session = await exchangeCode(code);
      const user = await getUserInfo(session.access_token, session.openid);
      return json(res, 200, {user, token: sign({sub: user.openid, iat: Date.now()})});
    } catch (error) {
      return json(res, 401, {error: 'wechat_login_failed', message: error.message});
    }
  });
});

server.listen(port, () => console.log(`TogetherFlow WeChat API listening on :${port}`));
