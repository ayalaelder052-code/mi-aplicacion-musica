import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata = { title: "Créditos" };

export default async function CreditsPage() {
  await requireUser();
  return (
    <div className="credits">
      <p className="kicker">Créditos</p>
      <h1>Música libre, con nombre y apellido.</h1>
      <article>
        <p>
          SOLA no es una tienda ni un servicio de descargas. La sala suena con piezas que sus autores publicaron bajo Creative Commons o dominio público, sobre todo a través de netlabels en Internet Archive, y con los enlaces que tú agregues.
        </p>
        <h2>Kevin MacLeod</h2>
        <p>
          Jazz Sampler y Classical Sampler: Kevin MacLeod (incompetech.com). Licensed under Creative Commons: By Attribution 3.0.{" "}
          <a href="http://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noreferrer">
            creativecommons.org/licenses/by/3.0
          </a>
        </p>
        <h2>Netlabels y archivo</h2>
        <p>
          El resto del catálogo inicial viene de publicaciones libres en{" "}
          <a href="https://archive.org/details/netlabels" target="_blank" rel="noreferrer">
            Internet Archive
          </a>
          , incluidos discos de Boogie Belgique, ProleteR, Candlegravity, Poodleplay Arkestra, Chico Correa & Electronic Band, Kay Grove, Francisco Pinto, Derek Clegg, Zak Whitefield, Flu, Emil Davydov y compilados de No-Source. Cada pieza guarda su licencia. Si la licencia pide crédito, el nombre del artista permanece visible.
        </p>
        <h2>Tu sello</h2>
        <p>El monograma de la sala —la S de vinilo y cerradura— es el logo de SOLA, hecho para esta puerta. No hay otra cuenta.</p>
        <h2>Fotografías</h2>
        <ul>
          <li>Sala: Việt Anh Nguyễn, Pexels.</li>
          <li>Vinilo: Eva Bronzini, Pexels.</li>
          <li>Tocadiscos: cottonbro studio, Pexels.</li>
        </ul>
      </article>
    </div>
  );
}
