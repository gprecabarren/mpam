export const oldTransferPrivacy = 'Si eliges transferencia bancaria, registramos el folio que nos informas y lo usamos junto con el monto y el estado de la reserva para comprobar el abono. El aviso queda pendiente de revisión antes de confirmar la hora. Si el sitio indica «Modo demostración», los datos bancarios y el monto que ves son de prueba.';
export const transferPrivacy = 'Si eliges transferencia bancaria, registramos tu aviso para revisar el abono antes de confirmar la hora. Al abrir WhatsApp, se prepara un mensaje para MPAM con el nombre de la reserva, su referencia, fecha, servicio y monto. Tú decides si lo envías desde WhatsApp. Puedes subir un comprobante de forma opcional. El archivo queda asociado a la reserva y solo las cuentas autorizadas del panel pueden consultarlo. La demostración utiliza datos ficticios.';

export const privacySeoDefaults = {
  title: 'Política de privacidad',
  description: 'Conoce cómo María Paz Aliaga Moscoso trata los datos de contacto, reservas, pagos y navegación en mpam.cl y cómo solicitar información sobre tus datos.',
};

export const privacyDefaults = {
  kicker: 'Datos personales',
  title: 'Política de privacidad',
  intro: 'Cómo se utilizan los datos al reservar una consulta, escribir a MPAM, enviar una opinión o navegar por el sitio.',
  contactTitle: 'Solicitudes sobre tus datos',
  contactText: 'Escribe al correo de contacto e indica qué datos o tratamiento quieres consultar. Si hace falta verificar tu identidad, te indicaremos qué información es necesaria para tramitar la solicitud.',
  contactEmail: '',
  sections: [
    {
      title: 'Quién es responsable',
      content: 'María Paz Aliaga Moscoso, abogada en Concepción, Chile, es la responsable del tratamiento de los datos personales que recibe a través de mpam.cl. Esta política se refiere al sitio y sus canales de reserva, contacto y opiniones. Si se inicia una asesoría profesional, los antecedentes del asunto se gestionan conforme al encargo y a los deberes de confidencialidad aplicables.',
    },
    {
      title: 'Reservas y contacto',
      content: 'Cuando reservas una consulta, solicitamos tu nombre, correo electrónico, teléfono, horario y medio de pago elegido. Usamos esos datos para identificar y gestionar la reserva, comunicarnos contigo cuando sea necesario y verificar el pago. Los campos obligatorios son necesarios para completar la reserva en línea.\n\nSi nos escribes por correo o WhatsApp, usamos tus datos de contacto y lo que compartas para responder y coordinar la atención. Para la primera coordinación, evita enviar antecedentes confidenciales, datos sensibles o documentos de terceros hasta acordar un canal apropiado.',
    },
    {
      title: 'Mercado Pago y transferencias',
      content: 'Si eliges Mercado Pago, el sitio envía al proveedor el correo, el monto y una referencia de tu reserva. Ingresas el medio de pago directamente en Mercado Pago. MPAM recibe la referencia y el estado de la operación para verificar el cobro y actualizar la hora reservada. Los datos de tu tarjeta se ingresan en la página de Mercado Pago, de acuerdo con su [declaración de privacidad](https://www.mercadolibre.cl/privacidad).\n\n'+transferPrivacy,
    },
    {
      title: 'Opiniones y sugerencias',
      content: 'Cuando envías una opinión o sugerencia, conservamos el nombre y el texto que indicas para moderarlos. Si se aprueba, ambos se muestran públicamente. El formulario te permite decidir si los envías. Evita incluir información privada, documentos o detalles que identifiquen a otras personas.',
    },
    {
      title: 'Medición de visitas y protección de formularios',
      content: 'Si aceptas la medición, Google Analytics, gestionado a través de Google Tag Manager, obtiene datos sobre las páginas visitadas, el origen de la visita y el navegador o dispositivo. Se emplean cookies u otros identificadores para elaborar estadísticas. El sitio guarda tu elección en el navegador. Puedes cambiarla desde «Preferencias de medición» en el pie de página.\n\nLos formularios de reserva y opiniones usan reCAPTCHA para distinguir envíos legítimos de automatizaciones abusivas. Google procesa señales técnicas del navegador y de la interacción cuando se carga esta verificación. [Cómo usa Google los datos de los sitios que utilizan sus servicios](https://policies.google.com/technologies/partner-sites?hl=es).',
    },
    {
      title: 'Alojamiento, almacenamiento y enlaces externos',
      content: '[Vercel](https://vercel.com/legal/privacy-notice) aloja el sitio y [Supabase](https://supabase.com/privacy) proporciona la base de datos donde se guardan las reservas y opiniones. Estos proveedores pueden procesar datos fuera de Chile para prestar sus servicios. Sus sistemas pueden registrar datos técnicos de conexión para operar y proteger el servicio.\n\nLa vista del mapa se carga desde [OpenStreetMap](https://osmfoundation.org/wiki/Privacy_Policy). Si abres enlaces a WhatsApp, LinkedIn, NexoAbogados, Google Maps o al sistema de pago, el servicio de destino tratará los datos conforme a su propia política.',
    },
    {
      title: 'Conservación y derechos',
      content: 'Conservamos la información durante el tiempo necesario para gestionar la reserva, responder consultas, revisar pagos o moderar opiniones. Algunos registros pueden mantenerse para atender una obligación legal o documentar una operación. El acceso a las reservas y a las opiniones pendientes se limita a las cuentas autorizadas del panel.\n\nDe acuerdo con la [Ley N.º 19.628](https://www.bcn.cl/leychile/navegar?idNorma=141599), puedes solicitar información sobre tus datos y su tratamiento, pedir que se rectifiquen y, cuando corresponda, que se eliminen o bloqueen. También puedes solicitar que revisemos la publicación de tu opinión o cambiar tu preferencia de medición.',
    },
  ],
};
