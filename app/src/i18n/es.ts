/** Source copy. Every key here must exist in en.ts too (the type makes sure). */
export const es = {
  appName: 'TicketSplit',
  common: {
    cancel: 'Cancelar',
    delete: 'Eliminar',
    done: 'Hecho',
    save: 'Guardar',
  },
  home: {
    newBill: 'Nueva cuenta',
    emptyTitle: 'Divide la cuenta en la mesa',
    emptyBody: 'Apunta lo que habéis pedido y quién estaba; la app reparte hasta el céntimo.',
    people: (count: number) => (count === 1 ? '1 persona' : `${count} personas`),
    deleteTitle: (title: string) => `¿Eliminar «${title}»?`,
    deleteBody: 'Se borrará del móvil y no se puede deshacer.',
    billActions: (title: string) => `Opciones de ${title}`,
    defaultTitle: (date: string) => `Cuenta del ${date}`,
  },
  bill: {
    titleLabel: 'Nombre de la cuenta',
    peopleSection: 'En la mesa',
    addPerson: 'Añadir persona',
    personPlaceholder: 'Nombre',
    remove: 'Quitar',
    removePerson: (name: string) => `Quitar a ${name}`,
    linesSection: 'Lo que habéis pedido',
    addLine: 'Añadir línea',
    noLines: 'Aún no hay nada. Añade cada línea del ticket con su importe.',
    noPeople: 'Añade a quienes estáis en la mesa.',
    total: 'Total',
    quantityTimes: (quantity: number) => `${quantity} ×`,
    next: 'Repartir',
  },
  line: {
    newTitle: 'Nueva línea',
    editTitle: 'Editar línea',
    description: 'Descripción',
    descriptionPlaceholder: 'Cerveza, montadito…',
    quantity: 'Cantidad',
    decrease: 'Una menos',
    increase: 'Una más',
    amount: 'Importe total de la línea',
    amountPlaceholder: '0,00',
    amountInvalid: 'Escribe un importe como en el ticket: 12,50',
    descriptionMissing: 'Escribe qué es',
    remove: 'Eliminar línea',
  },
  errors: {
    billNotFound: 'Esta cuenta ya no existe.',
  },
};

export type Strings = typeof es;
