export interface Coordinates {
  lat: number;
  lng: number;
}

export interface IncomingMessage {
  from: string;
  text: string;
  mediaReference?: string; // id del archivo adjunto, si lo hay
  location?: Coordinates;
  messageId?: string; // sirve para descartar webhooks repetidos
}

export interface OutboundButton {
  id: string;
  title: string; // máx. 20 caracteres (límite de WhatsApp)
}

export interface OutboundListRow {
  id: string;
  title: string; // máx. 24 caracteres
  description?: string; // máx. 72 caracteres
}

export interface OutboundList {
  buttonLabel: string; // máx. 20 caracteres
  rows: OutboundListRow[]; // máx. 10 filas
}

/** Mensaje del bot, independiente del canal. `buttons` y `list` son excluyentes. */
export interface OutboundMessage {
  text: string;
  buttons?: OutboundButton[]; // máx. 3
  list?: OutboundList;
}
