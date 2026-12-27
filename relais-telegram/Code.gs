/**
 * Relais Telegram — Dépôt de Danviller
 * La clé du robot est rangée dans Paramètres du projet > Propriétés du script > TOKEN.
 * Elle ne quitte jamais ce script : l'application n'envoie que le texte de la commande.
 */

// L'application envoie : { texte: "...", secret: "..." }
function doPost(e) {
  var props = PropertiesService.getScriptProperties();
  var token = (props.getProperty('TOKEN') || '').trim();
  var chatId = props.getProperty('CHAT_ID');
  var secret = props.getProperty('SECRET');
  var data = {};
  try { data = JSON.parse(e.postData.contents); } catch (err) {}

  if (!token || !chatId) return repondre({ ok: false, erreur: 'relais pas configuré' });
  if (secret && data.secret !== secret) return repondre({ ok: false, erreur: 'refusé' });
  if (!data.texte || String(data.texte).length > 4000) return repondre({ ok: false, erreur: 'texte vide ou trop long' });

  var r = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({ chat_id: chatId, text: String(data.texte) }),
    muteHttpExceptions: true
  });
  var rep = JSON.parse(r.getContentText());
  return repondre({ ok: !!rep.ok, erreur: rep.ok ? '' : (rep.description || 'échec') });
}

// Test rapide depuis le navigateur : ouvrir l'adresse du relais doit afficher "relais ok"
function doGet() {
  return ContentService.createTextOutput('relais ok');
}

/**
 * À lancer UNE fois, à la main, après avoir ajouté le robot au groupe
 * et écrit un message dans le groupe (« test » suffit).
 * Retrouve le numéro du groupe et le range dans CHAT_ID.
 */
function trouverLeGroupe() {
  var props = PropertiesService.getScriptProperties();
  var token = (props.getProperty('TOKEN') || '').trim();
  if (!token) throw new Error('Ajoute d\'abord la propriété TOKEN.');
  var r = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/getUpdates', { muteHttpExceptions: true });
  var maj = JSON.parse(r.getContentText()).result || [];
  var groupes = {};
  maj.forEach(function (u) {
    var m = u.message || u.my_chat_member || u.channel_post;
    var c = m && m.chat;
    if (c && (c.type === 'group' || c.type === 'supergroup')) groupes[c.id] = c.title;
  });
  var ids = Object.keys(groupes);
  if (!ids.length) throw new Error('Aucun groupe vu. Écris « test » dans le groupe puis relance.');
  props.setProperty('CHAT_ID', ids[ids.length - 1]);
  Logger.log('Groupe retenu : ' + groupes[ids[ids.length - 1]] + ' (' + ids[ids.length - 1] + ')');
}

function repondre(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// Diagnostic : affiche la réponse brute de Telegram (sans jamais afficher la clé)
function diagnostic() {
  var token = (PropertiesService.getScriptProperties().getProperty('TOKEN') || '');
  Logger.log('Clé : ' + token.length + ' caractères, espaces au bord : ' + (token !== token.trim()));
  var me = JSON.parse(UrlFetchApp.fetch('https://api.telegram.org/bot' + token.trim() + '/getMe', { muteHttpExceptions: true }).getContentText());
  Logger.log('Robot : ' + (me.ok ? '@' + me.result.username + ' — lit les messages de groupe : ' + me.result.can_read_all_group_messages : 'ERREUR ' + me.description));
  var wh = JSON.parse(UrlFetchApp.fetch('https://api.telegram.org/bot' + token.trim() + '/getWebhookInfo', { muteHttpExceptions: true }).getContentText());
  Logger.log('Webhook : ' + (wh.ok ? (wh.result.url || 'aucun') : wh.description));
  var up = JSON.parse(UrlFetchApp.fetch('https://api.telegram.org/bot' + token.trim() + '/getUpdates', { muteHttpExceptions: true }).getContentText());
  Logger.log('Mises à jour : ' + (up.ok ? up.result.length : 'ERREUR ' + up.description));
  (up.result || []).forEach(function (u) {
    var m = u.message || u.my_chat_member || u.channel_post || {};
    if (m.chat) Logger.log(' - ' + m.chat.type + ' « ' + (m.chat.title || m.chat.first_name) + ' » ' + m.chat.id);
  });
}
