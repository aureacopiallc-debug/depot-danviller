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

/* =====================================================================
 * RUPTURES — signalées dans le groupe Fournil, bloquées dans l'appli
 *   /rupture éclair chocolat   → bloque le produit (jusqu'au /dispo)
 *   /dispo éclair chocolat     → débloque
 *   /ruptures                  → liste ce qui est bloqué
 * Seuls les comptes Telegram listés dans la propriété AUTORISES (numéros
 * séparés par des virgules) peuvent bloquer ou débloquer.
 * Le robot relève le groupe chaque minute (déclencheur posé par installer()).
 * ===================================================================== */
var PROJET = 'cahier-du-labo-stock';
var BASE = 'https://firestore.googleapis.com/v1/projects/' + PROJET + '/databases/(default)/documents/';

// À lancer une fois : pose le relevé automatique toutes les minutes
function installer() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'releverTelegram') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('releverTelegram').timeBased().everyMinutes(1).create();
  Logger.log('Relevé automatique posé (toutes les minutes).');
}

function cleBase() {
  // clé publique de l'appli, lue dans sa configuration en ligne
  var c = CacheService.getScriptCache().get('cleBase');
  if (c) return c;
  var t = UrlFetchApp.fetch('https://aureacopiallc-debug.github.io/depot-danviller/config.js').getContentText();
  var m = t.match(/apiKey:\s*"([^"]+)"/);
  if (!m) throw new Error('clé de la base introuvable');
  CacheService.getScriptCache().put('cleBase', m[1], 21600);
  return m[1];
}

function normaliser(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function lireCollection(nom) {
  var r = UrlFetchApp.fetch(BASE + nom + '?pageSize=300&key=' + cleBase(), { muteHttpExceptions: true });
  var d = JSON.parse(r.getContentText());
  return (d.documents || []).map(function (doc) {
    var o = { id: doc.name.split('/').pop() };
    Object.keys(doc.fields || {}).forEach(function (k) { var v = doc.fields[k]; o[k] = v[Object.keys(v)[0]]; });
    return o;
  });
}

function trouverProduits(requete) {
  var q = normaliser(requete), mots = q.split(' ').filter(String);
  var produits = lireCollection('depot_produits');
  var exact = produits.filter(function (p) { return normaliser(p.nom) === q; });
  if (exact.length) return exact;
  return produits.filter(function (p) {
    var n = normaliser(p.nom);
    return mots.length && mots.every(function (m) { return n.indexOf(m) >= 0; });
  });
}

function envoyerGroupe(texte, repondreA) {
  var props = PropertiesService.getScriptProperties();
  var corps = { chat_id: props.getProperty('CHAT_ID'), text: texte };
  if (repondreA) corps.reply_to_message_id = repondreA;
  UrlFetchApp.fetch('https://api.telegram.org/bot' + (props.getProperty('TOKEN') || '').trim() + '/sendMessage', {
    method: 'post', contentType: 'application/json', payload: JSON.stringify(corps), muteHttpExceptions: true
  });
}

function releverTelegram() {
  var verrou = LockService.getScriptLock();
  if (!verrou.tryLock(5000)) return;
  try {
    var props = PropertiesService.getScriptProperties();
    var token = (props.getProperty('TOKEN') || '').trim(), chatId = String(props.getProperty('CHAT_ID') || '');
    if (!token || !chatId) return;
    var offset = Number(props.getProperty('OFFSET') || 0);
    var r = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/getUpdates?timeout=0&offset=' + (offset + 1), { muteHttpExceptions: true });
    var maj = JSON.parse(r.getContentText()).result || [];
    maj.forEach(function (u) {
      props.setProperty('OFFSET', String(u.update_id));
      if (u.callback_query) { traiterBouton(u.callback_query); return; }
      var m = u.message;
      if (!m || !m.text || String(m.chat.id) !== chatId) return;
      var t = m.text.trim();
      var cmd = (t.match(/^\/([a-zA-Zéè]+)(@\S+)?/) || [])[1];
      if (!cmd) return;
      cmd = cmd.toLowerCase();
      var reste = t.replace(/^\/\S+\s*/, '');
      var qui = (m.from.first_name || '') + (m.from.last_name ? ' ' + m.from.last_name : '');
      traiterCommande(cmd, reste, m.from.id, qui, m.message_id);
    });
  } finally { verrou.releaseLock(); }
}

function traiterCommande(cmd, reste, idTelegram, qui, msgId) {
  var props = PropertiesService.getScriptProperties();
  if (cmd === 'ruptures') {
    var liste = lireCollection('depot_ruptures');
    envoyerGroupe(liste.length
      ? 'En rupture :\n' + liste.map(function (x) { return '• ' + x.nom + ' (depuis ' + x.depuis + ', ' + x.par + ')'; }).join('\n')
      : 'Aucun produit en rupture.', msgId);
    return;
  }
  if (cmd !== 'rupture' && cmd !== 'dispo' && cmd !== 'chargement') return;

  var autorises = String(props.getProperty('AUTORISES') || '').split(',').map(function (s) { return s.trim(); });
  if (autorises.indexOf(String(idTelegram)) < 0) {
    var inconnus = JSON.parse(props.getProperty('INCONNUS') || '{}');
    inconnus[idTelegram] = qui; props.setProperty('INCONNUS', JSON.stringify(inconnus));
    envoyerGroupe(qui + ', tu n\'es pas encore autorisé à bloquer des produits. Adrien va t\'ajouter.', msgId);
    return;
  }
  if (cmd === 'chargement') { proposerChargement(msgId); return; }
  if (!reste) { envoyerGroupe('Précise le produit, par exemple : /' + cmd + ' éclair chocolat', msgId); return; }

  var trouves = trouverProduits(reste);
  if (!trouves.length) { envoyerGroupe('Je ne trouve aucun produit « ' + reste + ' ». Essaie avec un autre mot.', msgId); return; }
  if (trouves.length > 1) {
    envoyerGroupe('Plusieurs produits correspondent, précise :\n' + trouves.slice(0, 12).map(function (p) { return '• ' + p.nom; }).join('\n'), msgId);
    return;
  }
  var p = trouves[0], url = BASE + 'depot_ruptures/' + encodeURIComponent(p.id) + '?key=' + cleBase();
  if (cmd === 'rupture') {
    var depuis = Utilities.formatDate(new Date(), 'Europe/Paris', 'dd/MM à HH:mm');
    var r = UrlFetchApp.fetch(url, { method: 'patch', contentType: 'application/json', muteHttpExceptions: true,
      payload: JSON.stringify({ fields: { nom: { stringValue: p.nom }, depuis: { stringValue: depuis }, par: { stringValue: qui } } }) });
    envoyerGroupe(r.getResponseCode() === 200
      ? '⛔ ' + p.nom + ' est bloqué dans l\'appli de Danvillers, jusqu\'au /dispo.'
      : 'Échec du blocage de ' + p.nom + ' (' + r.getResponseCode() + ').', msgId);
  } else {
    var r2 = UrlFetchApp.fetch(url, { method: 'delete', muteHttpExceptions: true });
    envoyerGroupe(r2.getResponseCode() === 200
      ? '✅ ' + p.nom + ' est de nouveau disponible à la commande.'
      : 'Échec du déblocage de ' + p.nom + ' (' + r2.getResponseCode() + ').', msgId);
  }
}

// Affiche les comptes qui ont tenté une commande sans être autorisés (pour les ajouter à AUTORISES)
function voirInconnus() { Logger.log(PropertiesService.getScriptProperties().getProperty('INCONNUS') || 'aucun'); }


/* =====================================================================
 * CHARGEMENT — le livreur le valide depuis Telegram
 *   /chargement → le robot affiche ce qui part ce matin + bouton « Valider »
 *   La validation fige les quantités (base de la facture Adrien Tarnus → Margot Tarnus).
 * ===================================================================== */
function aujourdhuiParis() { return Utilities.formatDate(new Date(), 'Europe/Paris', 'yyyy-MM-dd'); }

function lireDoc(chemin) {
  var r = UrlFetchApp.fetch(BASE + chemin + '?key=' + cleBase(), { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return null;
  var d = JSON.parse(r.getContentText());
  return d.fields || {};
}
function carte(f) { // mapValue Firestore → objet { id: nombre }
  var o = {}; var m = (f && f.mapValue && f.mapValue.fields) || {};
  Object.keys(m).forEach(function (k) { var v = m[k]; o[k] = Number(v.integerValue || v.doubleValue || 0); });
  return o;
}
function chargePrevu(date) {
  var j = lireDoc('depot_jours/' + date) || {};
  var cmd = {};
  ['cmd_pain', 'cmd_patis', 'cmd_gateau'].forEach(function (c) {
    var q = carte(j[c]); Object.keys(q).forEach(function (k) { cmd[k] = (cmd[k] || 0) + q[k]; });
  });
  var charge = carte(j.charge);
  var produits = lireCollection('depot_produits');
  var noms = {};
  produits.forEach(function (p) {
    noms[p.id] = p.nom;
    if (p.poste !== 'danvillers' && charge[p.id] === undefined && (cmd[p.id] || 0) > 0) charge[p.id] = cmd[p.id];
  });
  var valide = j.livraison && j.livraison.mapValue && j.livraison.mapValue.fields && j.livraison.mapValue.fields.par;
  return { charge: charge, cmd: cmd, noms: noms, valide: valide ? (valide.stringValue || '') : '' };
}

function proposerChargement(msgId) {
  var d = aujourdhuiParis(), c = chargePrevu(d);
  var ids = Object.keys(c.charge).filter(function (k) { return c.charge[k] > 0; });
  if (c.valide) { envoyerGroupe('Le chargement du jour est déjà validé (par ' + c.valide + ').', msgId); return; }
  if (!ids.length) { envoyerGroupe('Rien à charger aujourd\'hui.', msgId); return; }
  var lignes = ids.map(function (k) {
    var manque = (c.cmd[k] || 0) - c.charge[k];
    return '• ' + (c.noms[k] || k) + ' : ' + c.charge[k] + (manque > 0 ? '  (commandé ' + c.cmd[k] + ', manque ' + manque + ')' : '');
  });
  var props = PropertiesService.getScriptProperties();
  UrlFetchApp.fetch('https://api.telegram.org/bot' + (props.getProperty('TOKEN') || '').trim() + '/sendMessage', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    payload: JSON.stringify({
      chat_id: props.getProperty('CHAT_ID'), reply_to_message_id: msgId,
      text: '🚚 CHARGEMENT du ' + d.split('-').reverse().join('/') + '\n\n' + lignes.join('\n') +
            '\n\nUn manquant ? Signale-le dans l\'appli (onglet Fournil) avant de valider.',
      reply_markup: { inline_keyboard: [[{ text: '✅ Valider le chargement', callback_data: 'valider:' + d }]] }
    })
  });
}

function traiterBouton(q) {
  var props = PropertiesService.getScriptProperties(), token = (props.getProperty('TOKEN') || '').trim();
  function repondreBouton(t) {
    UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/answerCallbackQuery', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      payload: JSON.stringify({ callback_query_id: q.id, text: t, show_alert: true }) });
  }
  var data = String(q.data || '');
  if (data.indexOf('valider:') !== 0) return;
  var autorises = String(props.getProperty('AUTORISES') || '').split(',').map(function (s) { return s.trim(); });
  var qui = (q.from.first_name || '') + (q.from.last_name ? ' ' + q.from.last_name : '');
  if (autorises.indexOf(String(q.from.id)) < 0) {
    var inconnus = JSON.parse(props.getProperty('INCONNUS') || '{}');
    inconnus[q.from.id] = qui; props.setProperty('INCONNUS', JSON.stringify(inconnus));
    repondreBouton('Tu n\'es pas encore autorisé. Adrien va t\'ajouter.'); return;
  }
  var d = data.split(':')[1];
  var c = chargePrevu(d);
  if (c.valide) { repondreBouton('Déjà validé par ' + c.valide + '.'); return; }
  var champs = {};
  Object.keys(c.charge).forEach(function (k) { champs[k] = { integerValue: String(c.charge[k]) }; });
  var h = Utilities.formatDate(new Date(), 'Europe/Paris', 'HH:mm');
  var url = BASE + 'depot_jours/' + d + '?key=' + cleBase() + '&updateMask.fieldPaths=charge&updateMask.fieldPaths=livraison&updateMask.fieldPaths=d';
  var r = UrlFetchApp.fetch(url, { method: 'patch', contentType: 'application/json', muteHttpExceptions: true,
    payload: JSON.stringify({ fields: {
      d: { stringValue: d },
      charge: { mapValue: { fields: champs } },
      livraison: { mapValue: { fields: { par: { stringValue: qui + ' (Telegram)' }, h: { stringValue: h } } } }
    } }) });
  if (r.getResponseCode() !== 200) { repondreBouton('Échec de la validation (' + r.getResponseCode() + ').'); return; }
  repondreBouton('Chargement validé.');
  envoyerGroupe('✅ Chargement du ' + d.split('-').reverse().join('/') + ' validé par ' + qui + ' à ' + h + '.');
}

/* =====================================================================
 * MENU — à lancer une fois : bouton « Menu » (liste des commandes)
 * + clavier permanent en bas du groupe + message épinglé
 * ===================================================================== */
function configurerMenu() {
  var props = PropertiesService.getScriptProperties();
  var api = 'https://api.telegram.org/bot' + (props.getProperty('TOKEN') || '').trim() + '/';
  function appel(m, corps) {
    return JSON.parse(UrlFetchApp.fetch(api + m, { method: 'post', contentType: 'application/json',
      payload: JSON.stringify(corps), muteHttpExceptions: true }).getContentText());
  }
  var cmds = [
    { command: 'chargement', description: 'Voir et valider le chargement du camion' },
    { command: 'ruptures', description: 'Produits bloqués en ce moment' },
    { command: 'rupture', description: 'Bloquer un produit : /rupture baguette' },
    { command: 'dispo', description: 'Débloquer un produit : /dispo baguette' }
  ];
  Logger.log(JSON.stringify(appel('setMyCommands', { commands: cmds })));
  Logger.log(JSON.stringify(appel('setMyCommands', { commands: cmds, scope: { type: 'all_group_chats' } })));
  Logger.log(JSON.stringify(appel('setChatMenuButton', { menu_button: { type: 'commands' } })));
  var m = appel('sendMessage', {
    chat_id: props.getProperty('CHAT_ID'),
    text: '📋 Fournil — Danvillers\n\n🚚 /chargement : voir et valider le camion (Ludo)\n📦 /ruptures : ce qui est bloqué\n\nRuptures et manquants : appli, onglet Fournil.',
    reply_markup: { keyboard: [[{ text: '/chargement' }, { text: '/ruptures' }]], resize_keyboard: true, is_persistent: true }
  });
  Logger.log(JSON.stringify(m.ok ? 'message ok' : m));
  if (m.ok) Logger.log(JSON.stringify(appel('pinChatMessage', { chat_id: props.getProperty('CHAT_ID'), message_id: m.result.message_id, disable_notification: true })));
}
