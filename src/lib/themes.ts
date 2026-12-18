export const themeIds = ['perla', 'riviera', 'tierra'] as const;
export type Theme = typeof themeIds[number];

export const themes: Record<Theme, { name: string; swatches: string[] }> = {
  perla: { name: 'Blanco perla', swatches: ['#f7f3e8', '#dccaab', '#b99668', '#382c21'] },
  riviera: { name: 'Riviera turquesa', swatches: ['#fcfcf8', '#e6e9e8', '#bed5d4', '#5b9da1'] },
  tierra: { name: 'Tierra y mar', swatches: ['#f7ede2', '#b5b89f', '#aa6546', '#233a3d'] },
};
