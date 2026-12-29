// Clases de los campos de texto del asistente (aparte de campos.tsx para que Fast Refresh funcione)

export const claseEntrada = (error?: boolean) =>
  `w-full h-11 bg-[#0d0b16] border rounded-xl px-3.5 text-sm text-[#f0eefa] placeholder:text-[#4a4360] focus:outline-none transition-colors ${
    error ? "border-red-500/60 focus:border-red-500" : "border-[#2a2140] focus:border-[#946ed9]"
  }`;

export const claseArea = (error?: boolean) =>
  `${claseEntrada(error).replace("h-11", "min-h-[8rem]")} py-3 leading-relaxed resize-y`;
