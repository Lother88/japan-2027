/**
 * Estancias de hotel — zona de cada estancia y el hotel reservado (todas pagadas, por Booking).
 *
 * Fuentes: docs/propuestas-diseno/itinerario-data.js (`hotels`) y docs/zonas-hoteles-2027.md
 * (zona y motivos); el hotel, de las confirmaciones de Booking (leídas el 3 dic 2026).
 * El hotel es solo para dormir: manda la ubicación respecto al itinerario y a los días con
 * maletas. Coladas del vie 14, jue 20 y lun 24 (Kanazawa, Kioto y Osaka). Fechas ISO de entrada
 * y salida; `nights` = noches de la estancia; `maps` abre el propio hotel en Google Maps.
 *
 * PRIVACIDAD: la web es pública. Aquí NUNCA van números de confirmación, PIN, números de check-in
 * ni el nombre o el correo de quien reserva: están en los emails de Booking.
 */

import type { Hotel } from './types'

export const hotels: readonly Hotel[] = [
  {
    id: 'tokio1',
    citySlug: 'tokio',
    area: 'Shin-Okachimachi (entre Ueno y Asakusa)',
    checkIn: '2027-05-08',
    checkOut: '2027-05-12',
    nights: 4,
    maps: 'APA Hotel Asakusa Shin Okachimachi Ekimae',
    laundry: false,
    reasons: [
      'Skyliner directo desde Narita a Ueno',
      'El Jōetsu Shinkansen (a Takaragawa) sale de la misma estación',
      'Línea Ginza directa a Ginza y Shibuya; línea Hibiya a Tsukiji',
      'Yanaka y Kanda Myōjin quedan a pie',
    ],
    booking: {
      name: 'APA Hotel Asakusa Shin Okachimachi Ekimae',
      address: 'Motoasakusa 1-6-11, Taito-ku, Tokio',
      phone: '+81 3 5830 5611',
      checkInHours: 'de 15:00 a 00:00',
      checkOutHours: 'hasta las 10:00',
      meals: 'Sin comidas',
    },
  },
  {
    id: 'takaragawa',
    citySlug: 'takaragawa',
    area: 'Ryokan Ōsenkaku',
    checkIn: '2027-05-12',
    checkOut: '2027-05-13',
    nights: 1,
    maps: 'Takaragawa Onsen Osenkaku',
    laundry: false,
    reasons: ['Ryokan único del manantial; lanzadera desde Jōmō-Kōgen confirmada por el hotel'],
    booking: {
      name: 'Takaragawa Onsen Ousenkaku',
      address: 'Fujiwara 1899, Minakami (Gunma)',
      phone: '+81 278 75 2611',
      checkInHours: 'de 14:00 a 15:00',
      checkOutHours: 'de 08:00 a 10:00',
      meals: 'Cena (de 18:00 a 20:00) y desayuno incluidos',
      // Confirmada por el ryokan por mensaje de Booking
      shuttle: [
        'Ida: mié 12 may a las 13:00 desde la estación de Jōmō-Kōgen, reservada para 4',
        'Salir por la salida Este: la estación es pequeña y solo tiene 2 salidas',
        'El autobús lleva «Takaragawa Onsen» en el lateral y el conductor espera allí',
        'Vuelta: jue 13 may a las 9:30 delante de la entrada del ryokan; llega a Jōmō-Kōgen hacia las 10:20',
      ],
    },
  },
  {
    id: 'kanazawa',
    citySlug: 'kanazawa',
    area: 'Estación (salida este) / Ōmichō',
    checkIn: '2027-05-13',
    checkOut: '2027-05-15',
    nights: 2,
    maps: 'Kanazawa Manten Hotel Ekimae',
    laundry: true,
    reasons: [
      'Se llega en Shinkansen y el bus Nōhi a Takayama sale de la estación',
      'Ōmichō a 10 min a pie; Higashi Chaya a unos 20',
    ],
    booking: {
      name: 'Kanazawa Manten Hotel Ekimae',
      address: 'Kitayasue 1-6-1, Kanazawa (Ishikawa)',
      phone: '+81 76 265 0100',
      checkInHours: 'desde las 15:00',
      checkOutHours: 'hasta las 11:00',
      meals: 'Sin comidas',
    },
  },
  {
    id: 'takayama',
    citySlug: 'takayama',
    area: 'Junto a la estación JR',
    checkIn: '2027-05-15',
    checkOut: '2027-05-17',
    nights: 2,
    maps: 'Super Hotel Hida Takayama',
    laundry: false,
    reasons: [
      'El centro de autobuses Nōhi (bus de las 7:20 a Shirakawa-go) está junto a la estación',
      'El tren a Kioto del lunes sale de la misma estación',
      'Sanmachi a 10 min a pie',
    ],
    booking: {
      name: 'Super Hotel Hida Takayama',
      address: 'Tenman-machi 4-76, Takayama (Gifu)',
      phone: '+81 577 32 9000',
      checkInHours: 'de 15:00 a 00:00',
      checkOutHours: 'hasta las 10:00',
      meals: 'Desayuno incluido',
    },
  },
  {
    id: 'kioto',
    citySlug: 'kioto',
    area: 'Gojō (Shimogyō), al oeste del centro',
    checkIn: '2027-05-17',
    checkOut: '2027-05-21',
    nights: 4,
    maps: 'KIORI Exec Gojo Kyoto',
    // Lavadoras y secadoras de autoservicio según la ficha de Booking (colada del jue 20)
    laundry: true,
    reasons: [
      'Metro Gojō (línea Karasuma) a unos 10 min a pie: una parada de la estación de Kioto',
      'JR Tambaguchi a unos 12 min a pie: línea Sagano, directa a Saga-Arashiyama',
      'Taxi corto a la estación de Kioto para los dos días con maletas (17 y 21)',
    ],
    booking: {
      name: 'KIORI Exec Gojo',
      address: '575 Kakimotocho, Shimogyo-ku, Kioto 600-8357',
      phone: '+81 75 496 6155',
    },
  },
  {
    id: 'osaka',
    citySlug: 'osaka',
    area: 'Namba (junto a JR Namba)',
    checkIn: '2027-05-21',
    checkOut: '2027-05-25',
    nights: 4,
    maps: 'APA Hotel & Resort Osaka Namba Ekimae Tower',
    laundry: true,
    reasons: [
      'El Kintetsu de Nara termina en Namba',
      'Línea Midōsuji directa a Shin-Osaka, a Umeda y a Minoh-Kayano (Katsuo-ji)',
      'Kuromon, Dōtonbori y Den Den Town a pie',
    ],
    booking: {
      name: 'APA Hotel & Resort Osaka Namba Ekimae Tower',
      address: 'Minatomachi 1-2-13, Naniwa-ku, Osaka',
      phone: '+81 570 010 711',
      checkInHours: 'de 15:00 a 00:00',
      checkOutHours: 'hasta las 10:00',
      meals: 'Sin comidas',
    },
  },
  {
    id: 'tokio2',
    citySlug: 'tokio',
    area: 'Asakusa',
    checkIn: '2027-05-25',
    checkOut: '2027-05-28',
    nights: 3,
    maps: 'APA Hotel Asakusa Ekimae',
    laundry: false,
    reasons: [
      'Sensō-ji a las 7:30 a pie; Skytree a unos 20 min andando',
      'Akihabara a 5 min en tren',
      'Día 28: taxi a Ueno (~10 min) para el Skyliner, o tren directo a Narita desde Asakusa',
    ],
    booking: {
      name: 'APA Hotel Asakusa Ekimae',
      address: 'Komagata 1-12-16, Taito-ku, Tokio 111-0043',
      phone: '+81 3 5830 9611',
    },
  },
] as const
