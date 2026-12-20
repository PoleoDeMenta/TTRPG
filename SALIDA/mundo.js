// Generado automáticamente por ACTUALIZAR_DATOS.bat. No editar a mano.
window.DB = window.DB || {};
DB.config = {
  "cantidad": {
    "1": "max",
    "2": 2,
    "3": 1,
    "4": 1
  },
  "rangosEtapa": {
    "1": {
      "1": "1-7",
      "2": "8-10"
    },
    "2": {
      "1": "1-4",
      "2": "5-8",
      "3": "9-10"
    },
    "3": {
      "1": "1-3",
      "2": "4-6",
      "3": "7-9",
      "4": "10"
    },
    "4": {
      "2": "1-2",
      "3": "3-6",
      "4": "7-10"
    }
  }
};

DB.terrenos = [
  {
    "id": "camino",
    "nombre": "Camino",
    "encuentro": 4,
    "familias": [
      [
        "Lobo",
        "1-5"
      ],
      [
        "Goblin",
        "6-10"
      ]
    ]
  },
  {
    "id": "llanura",
    "nombre": "Llanura",
    "encuentro": 5,
    "familias": [
      [
        "Lobo",
        "1-4"
      ],
      [
        "Limo",
        "5-7"
      ],
      [
        "Goblin",
        "8-10"
      ]
    ]
  },
  {
    "id": "bosque",
    "nombre": "Bosque",
    "encuentro": 5,
    "familias": [
      [
        "Lobo",
        "1-4"
      ],
      [
        "Limo",
        "5-7"
      ],
      [
        "Goblin",
        "8-10"
      ]
    ]
  },
  {
    "id": "lago",
    "nombre": "Lago",
    "encuentro": 5,
    "familias": [
      [
        "Limo",
        "1-6"
      ],
      [
        "Acuática",
        "7-10"
      ]
    ]
  },
  {
    "id": "montana",
    "nombre": "Montaña",
    "encuentro": 7,
    "familias": [
      [
        "Murciélago",
        "1-4"
      ],
      [
        "Lobo",
        "5-7"
      ],
      [
        "Goblin",
        "8-10"
      ]
    ]
  },
  {
    "id": "ciudad",
    "nombre": "Ciudad",
    "encuentro": 0,
    "familias": []
  },
  {
    "id": "aldea",
    "nombre": "Aldea",
    "encuentro": 0,
    "familias": []
  }
];

DB.misiones = [
  {
    "id": "libre",
    "nombre": "Libre (sin misión)",
    "tipo": "",
    "disponibleEn": "",
    "tipoSecundaria": "",
    "idEncuentro": "",
    "objeto": "",
    "descripcion": "",
    "objetivo": "",
    "limite": 50,
    "etapas": [],
    "fijos": []
  },
  {
    "id": "A",
    "nombre": "A · El bosque que se apaga",
    "tipo": "principal",
    "disponibleEn": "",
    "tipoSecundaria": "",
    "idEncuentro": "",
    "objeto": "",
    "descripcion": "El bosque de las hadas está en peligro. Un poder oscuro está consumiendo su magia y su guardián, el árbol de las hadas, está corrompiendo el bosque.",
    "objetivo": "Salva el bosque de las hadas poniendo fin al poder oscuro que lo asola.",
    "limite": 23,
    "etapas": [
      [
        1,
        9
      ],
      [
        10,
        16
      ],
      [
        17,
        23
      ]
    ],
    "fijos": [
      {
        "id": "A01",
        "nombre": "Semijefe: Nessa, serpiente del Lago Hessa (nodo 7)",
        "nota": "Encuentro provisional para probar la misión secundaria.",
        "enemigos": [
          {
            "familia": "Serpiente Hessa",
            "rango": 1,
            "n": 1,
            "rangosDesde": [
              4,
              8,
              12
            ]
          }
        ]
      },
      {
        "id": "A02",
        "nombre": "Jefe: Ancestro marchito (nodo 4)",
        "nota": "Sube de rango en la casilla 17.",
        "enemigos": [
          {
            "familia": "Árbol marchito",
            "rango": 1,
            "n": 1,
            "rangosDesde": [
              6,
              12,
              17
            ]
          }
        ]
      }
    ]
  },
  {
    "id": "A01",
    "nombre": "A01 · El misterio del lago Hessa",
    "tipo": "secundaria",
    "disponibleEn": "A",
    "tipoSecundaria": "combate",
    "idEncuentro": "A01",
    "objeto": "",
    "descripcion": "El espíritu guardián del lago Hessa, la serpiente Nessa, se ha enfurecido debido a la corrupción del bosque. Debemos calmar su ira antes de que sea demasiado tarde.",
    "objetivo": "Enfréntate y derrota a Nessa, guardián del lago.",
    "limite": 12,
    "etapas": [],
    "fijos": []
  },
  {
    "id": "B",
    "nombre": "B · La cueva (esbozo)",
    "tipo": "principal",
    "disponibleEn": "",
    "tipoSecundaria": "",
    "idEncuentro": "",
    "objeto": "",
    "descripcion": "",
    "objetivo": "",
    "limite": 50,
    "etapas": [],
    "fijos": [
      {
        "id": "B01",
        "nombre": "Gólem de cristal (nodo 11)",
        "nota": "DATOS PENDIENTES: faltan los datos del Gólem de cristal.",
        "enemigos": []
      },
      {
        "id": "B02",
        "nombre": "Fénix (opcional, nodo 10)",
        "nota": "Jefe opcional difícil; el rango se elige al empezar.",
        "enemigos": [
          {
            "familia": "Fénix ancestral",
            "rango": null,
            "n": 1,
            "rangosDesde": null
          }
        ]
      }
    ]
  },
  {
    "id": "B01",
    "nombre": "B01 · Misión secundaria de prueba",
    "tipo": "secundaria",
    "disponibleEn": "B",
    "tipoSecundaria": "objeto",
    "idEncuentro": "",
    "objeto": "Objeto de prueba",
    "descripcion": "Descripción de prueba.",
    "objetivo": "Objetivo de prueba.",
    "etapas": [],
    "fijos": []
  },
  {
    "id": "T1",
    "nombre": "Test · Prueba de misión",
    "tipo": "principal",
    "disponibleEn": "",
    "tipoSecundaria": "",
    "idEncuentro": "",
    "objeto": "",
    "descripcion": "",
    "objetivo": "",
    "limite": 36,
    "etapas": [
      [
        1,
        9
      ],
      [
        10,
        16
      ],
      [
        17,
        23
      ],
      [
        24,
        36
      ]
    ],
    "fijos": []
  }
];

