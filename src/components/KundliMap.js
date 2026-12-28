export default function KundliMap({rows}) {
  return (
        <svg
          style={{width:"100%",maxWidth:360,display:"block",margin:"auto",background:"#fffbec",fill:"#362305"}} viewBox="0 0 320 320"
          aria-label="North Indian birth chart, whole sign houses"
          role="img"
        >
          <path
            d="M1 1H319V319H1Z M1 1L319 319 M319 1L1 319 M160 1L319 160L160 319L1 160Z"
            fill="none"
            stroke="#c59a3a"
          />
          {[
            [160, 80],
            [80, 29],
            [30, 80],
            [80, 160],
            [30, 240],
            [80, 291],
            [160, 240],
            [240, 291],
            [290, 240],
            [240, 160],
            [290, 80],
            [240, 29],
          ].map(([x, y], i) => {
            const list = rows[i].planets.map(name => name.slice(0,2));
            return (
              <g
                key={i}
                textAnchor="middle"
                transform={`translate(${x} ${y - 6 * Math.ceil(list.length / 3)})`}
              >
                <text fill="#966010" fontSize="11">
                  {rows[i].sign + 1}
                </text>
                {list.map(
                  (_, j) =>
                    j % 3 === 0 && (
                      <text key={j} y={14 + 4 * j} fontSize="10">
                        {list.slice(j, j + 3).join(" ")}
                      </text>
                    ),
                )}
              </g>
            );
          })}
        </svg>
  );
}
