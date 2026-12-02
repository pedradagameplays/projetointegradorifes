#include <Arduino.h>
#include <WiFi.h>
#include <ESPmDNS.h>
#include <LittleFS.h>
#include <ESPAsyncWebServer.h>
#include <IRremoteESP8266.h>
#include <IRsend.h>
#include <EpsonIR.h>
#include <IRac.h>
#include <IRutils.h>
const char* rede = "VITOR 2.4";
const char* senha = "flexinha12";
const uint16_t IR_PIN = 4;
IRsend irsend(IR_PIN);
IRac ac(IR_PIN); 
EpsonIR projetor(IR_PIN);
struct ComandoEpson {
  const char* nome;
  uint8_t valor;
};
#define CODIGO_EPSON(comando) {#comando, comando}
const ComandoEpson COMANDOS_EPSON[] = {
CODIGO_EPSON(EPSON_CMD_POWER),
CODIGO_EPSON(EPSON_CMD_SOURCE_SEARCH),
CODIGO_EPSON(EPSON_CMD_HOME),
CODIGO_EPSON(EPSON_CMD_FREEZE),
CODIGO_EPSON(EPSON_CMD_VOL_UP),
CODIGO_EPSON(EPSON_CMD_VOL_DOWN),
CODIGO_EPSON(EPSON_CMD_MENU),
CODIGO_EPSON(EPSON_CMD_ASPECT),
CODIGO_EPSON(EPSON_CMD_UP),
CODIGO_EPSON(EPSON_CMD_DOWN),
CODIGO_EPSON(EPSON_CMD_LEFT),
CODIGO_EPSON(EPSON_CMD_RIGHT),
CODIGO_EPSON(EPSON_CMD_ZOOM_IN),
CODIGO_EPSON(EPSON_CMD_ZOOM_OUT),
CODIGO_EPSON(EPSON_CMD_ENTER),
CODIGO_EPSON(EPSON_CMD_ESC),
}; //isso e meio que um truque
bool mandarComandoEpson(const String& nome){
  for (const ComandoEpson& comando : COMANDOS_EPSON){
    if (nome == comando.nome){
      projetor.send(comando.valor);
      return true;
    }
  }
  return false;
}
AsyncWebServer server(80);
//
String param(AsyncWebServerRequest* req, const char* name) {
  return req->hasParam(name, true) ? req->getParam(name, true)->value() : String();
}
//
stdAc::opmode_t parseMode(const String& modo) {
  if (modo == "cool") return stdAc::opmode_t::kCool;
  if (modo == "heat") return stdAc::opmode_t::kHeat;
  if (modo == "dry")  return stdAc::opmode_t::kDry;
  if (modo == "fan")  return stdAc::opmode_t::kFan;
  return stdAc::opmode_t::kAuto;
}
stdAc::fanspeed_t parseFan(const String& vento) {
  if (vento == "low")    return stdAc::fanspeed_t::kLow;
  if (vento == "medium") return stdAc::fanspeed_t::kMedium;
  if (vento == "high")   return stdAc::fanspeed_t::kHigh;
  return stdAc::fanspeed_t::kAuto;
}
//
// le estrutura do envio: protocolo=NEC&bits=32&codigo=0x20DF10EF
void handleSendCode(AsyncWebServerRequest* req) {
  if (param(req, "protocolo") == "EPSON") {
  if(mandarComandoEpson(param(req, "codigo"))) req->send(200, "text/plain", "ok");
    else req->send(400, "text/plain", "oxi?? codigo desconhecido");
  return;
}
  decode_type_t protocolo = strToDecodeType(param(req, "protocolo").c_str()); //define protocolo a partir do botao apertado/disp selecionado
  String codeText = param(req, "codigo");
  if (protocolo == decode_type_t::UNKNOWN || codeText.isEmpty()) {
    req->send(400, "text/plain", "Vixi isso nao era pra acontecer");
    return;
  }

  uint64_t codigo = strtoull(codeText.c_str(), nullptr, 16);                   //define o codigo a partir do botao apertado/dispo selecionado   
  uint16_t bits = req->hasParam("bits", true) ? param(req, "bits").toInt() : 32;  //define os bits a partir do botao apertado/disp selecionado

  if (irsend.send(protocolo, codigo, bits)) req->send(200, "text/plain", "ok");
  else req->send(400, "text/plain", "nao pode ser enviado como unico codigo");
}
//
//le estrutura do envio(so q pra ar condicionado):
//protocolo=GREE&modelo=1&power=1&modo=cool&temp=24&vento=auto&swing=0&turbo=0&light=1
void handleSendAc(AsyncWebServerRequest* req) {
  decode_type_t protocolo = strToDecodeType(param(req, "protocolo").c_str());
  if (!IRac::isProtocolSupported(protocolo)) {
    req->send(400, "text/plain", "protocolo de AC nao suportado");
    return;
  }
  //definicao do controle do ar
  ac.next.protocol = protocolo;
  ac.next.model    = req->hasParam("modelo", true) ? param(req, "modelo").toInt() : -1;
  ac.next.power    = param(req, "power") == "1";
  ac.next.mode     = parseMode(param(req, "modo"));
  ac.next.celsius  = true;
  ac.next.degrees  = param(req, "temp").toFloat();
  ac.next.fanspeed = parseFan(param(req, "vento"));
  ac.next.swingv   = param(req, "swing") == "1" ? stdAc::swingv_t::kAuto : stdAc::swingv_t::kOff;
  ac.next.turbo    = param(req, "turbo") == "1";
  ac.next.light    = param(req, "light") == "1";

  ac.sendAc();
  req->send(200, "text/plain", "ok");
}
//
void setup() {
  Serial.begin(115200);
  irsend.begin();
  projetor.begin();
  LittleFS.begin(true);
  WiFi.begin(rede, senha);
  while (WiFi.status() != WL_CONNECTED) delay(250);
  Serial.println(WiFi.localIP());
  Serial.println(WiFi.localIP());
  Serial.println(WiFi.localIP());
  MDNS.begin("remote");
  server.on("/api/enviar/a", HTTP_POST, handleSendCode); //api dos "normais"
  server.on("/api/enviar/b", HTTP_POST, handleSendAc); //api do ar
  server.serveStatic("/", LittleFS, "/").setDefaultFile("index.html");

  // fala o request que deu errado
  server.onNotFound([](AsyncWebServerRequest* req) {
    String message = String("Vixi, deu errado ") + req->methodToString() + " " + req->url();
    Serial.println(message);
    req->send(404, "text/plain", message);
  });
  server.begin();
}

void loop() {
}
