import { mapLabels, MapLabel } from "./labels"

const LINE = 1.2
const height = (line: string) => line ? LINE : LINE / 2

const Label = ({ x, y, size, text, start, turn, outside }: MapLabel) => {
  const lines = text.split("\n")
  const total = lines.reduce((sum, line) => sum + height(line), 0)
  // From the block's top to its first baseline: half a line, then half a capital's height
  const first = y + size * (0.36 + LINE / 2 - total / 2)
  const tops = lines.map((_, i) => lines.slice(0, i).reduce((sum, line) => sum + height(line), 0))
  return (
    <text
      fontSize={size}
      textAnchor={start ? "start" : "middle"}
      fill={outside ? "var(--foreground)" : undefined}
      transform={turn ? `rotate(-90 ${x} ${y})` : undefined}
    >
      {lines.map((line, i) => line && (
        <tspan key={i} x={x} y={+(first + tops[i] * size).toFixed(1)}>{line}</tspan>
      ))}
    </text>
  )
}

export default function HospitalMapSVG() {
  return (
    <>
      <defs>
        <marker
          style={{
            overflow: "visible",
          }}
          id="b"
          refX={0}
          refY={0}
          orient="auto-start-reverse"
          markerWidth={1}
          markerHeight={1}
          viewBox="0 0 1 1"
          preserveAspectRatio="xMidYMid"
        >
          <path
            transform="scale(.5)"
            style={{
              fill: "context-stroke",
              fillRule: "evenodd",
              stroke: "context-stroke",
              strokeWidth: "1pt",
            }}
            d="m5.77 0-8.65 5V-5Z"
          />
        </marker>
      </defs>
      <path
        style={{
          fill: "#fac5f3",
          fillOpacity: 1,
          stroke: "#d3d3d6",
          strokeWidth: 0,
          strokeDasharray: "none",
          strokeOpacity: 1,
        }}
        d="M1487.659 651.141h202.517v251.25h-202.517z"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.559949,
          strokeDasharray: "none",
        }}
        d="M1487.659 651.141h75.061v183.981h-75.061z"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.483285,
          strokeDasharray: "none",
        }}
        d="M1562.486 650.907h126.837v41.97h-126.837z"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.526159,
          strokeDasharray: "none",
        }}
        d="M1656 819.738h32.526v45.934H1656z"
      />
      <path
        style={{
          fill: "#fac5f3",
          fillOpacity: 1,
          stroke: "#d3d3d6",
          strokeWidth: 0,
          strokeDasharray: "none",
          strokeOpacity: 1,
        }}
        d="M959.517 1102.937h731.388v493.389H959.517z"
      />
      <path
        d="M1486.334 1507.731v49.255h-51.636v-49.255h-39.437v142.137h127.68v-142.137z"
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.950983,
        }}
        transform="translate(-119.125 -109.008)"
      />
      <path
        d="M1233.69 1212.198c19.42 18.95 28.91 38.066 28.91 65.2a100.7 100.7 0 0 1-33.147 74.68l51.85 101.556h47.678v-241.29z"
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.933,
        }}
        transform="translate(-119.125 -109.008)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.717755,
          strokeDasharray: "none",
        }}
        d="M1097.222 1471.479h115.16v103.726h-115.16z"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.933,
          strokeDasharray: "none",
        }}
        d="M1540.024 1212.883h206.509v74.793h-206.509z"
        transform="translate(-119.125 -109.008)"
      />
      <path
        style={{
          display: "inline",
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.9713,
          strokeDasharray: "none",
        }}
        d="M284.14 1091.96h269.632v88.515H284.14z"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 1.01388,
          strokeDasharray: "none",
        }}
        d="M1045.996 1131.633h81.134v50.657h-81.134z"
        transform="translate(-119.125 -109.008)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.933,
          strokeDasharray: "none",
        }}
        d="M310.448 236.409H741.52v66.93H310.448z"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.947187,
          strokeDasharray: "none",
        }}
        d="M64.056.474h674.95v193.064H64.056z"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.933,
          strokeDasharray: "none",
        }}
        d="M422.469 532.964h144.7v71.313h-144.7z"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.933,
          strokeDasharray: "none",
        }}
        d="M422.488 604.214h144.753v18.56H422.488zm-112.124-64.856h86.331v83.684h-86.331zm.135-138.699h86.574v114.612h-86.574z"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.937,
          strokeDasharray: "none",
        }}
        d="M567.419 532.879h75.015v90.15h-75.015z"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.933,
          strokeDasharray: "none",
        }}
        d="M310.498 303.819h61.838v64.145h-61.838z"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.933,
          strokeDasharray: "none",
        }}
        d="M371.795 303.552h121.312v35.998H371.795zm.272 36.372h95.22v37.015h-95.22z"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.933207,
          strokeDasharray: "none",
        }}
        d="M467.502 340.206h85.76v37.235h-85.76z"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.933,
          strokeDasharray: "none",
        }}
        d="M493.436 303.839h60.278v36.311h-60.278z"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.933,
          strokeDasharray: "none",
        }}
        d="M553.686 303.928h54.624v60.307h-54.624zm54.973-.124h54.624v60.307h-54.624zm55.074 212.677h76.965v105.355h-76.965zm-.051-212.432h76.965v105.355h-76.965zm9.016 105.663h68.049v106.539h-68.049z"
      />
      <g transform="translate(-112.775 -105.833)">
        <circle
          style={{
            fill: "#61e6eb",
            fillOpacity: 1,
            stroke: "#000",
            strokeWidth: 0.8713,
          }}
          cx={623.584}
          cy={1407.756}
          r={20.404}
        />
      </g>
      <g transform="translate(-131.86 -109.008)">
        <circle
          style={{
            fill: "#61e6eb",
            fillOpacity: 1,
            stroke: "#000",
            strokeWidth: 0.8713,
          }}
          cx={1005.396}
          cy={1281.382}
          r={20.404}
        />
      </g>
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.471922,
          strokeDasharray: "none",
        }}
        d="M1476.755 1130.196h122.636v81.901h-122.636z"
        transform="translate(-119.125 -109.008)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.616365,
          strokeDasharray: "none",
        }}
        d="M1357.627 873.541h122.64v139.71h-122.64z"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 1.0213,
          strokeDasharray: "none",
        }}
        d="M953.459 1388.352h124.74v102.042h-124.74z"
        transform="translate(-119.124 -109.008)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.933,
          strokeDasharray: "none",
        }}
        d="M216.01 780.265h212.74v379.356H216.01z"
        transform="translate(-119.125 -109.008)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 1.01995,
          strokeDasharray: "none",
        }}
        d="M670.157 1424.435H953.46v65.959H670.157z"
        transform="translate(-119.125 -109.008)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.933,
          strokeDasharray: "none",
        }}
        d="M670.002 1490.112h94.248v112.713h-94.248z"
        transform="translate(-119.125 -109.008)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.933,
          strokeDasharray: "none",
        }}
        d="M764.329 1490.444h28.47v112.445h-28.47z"
        transform="translate(-119.125 -109.008)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.933,
          strokeDasharray: "none",
        }}
        d="M671.426 1626.069h93.809v77.164h-93.809z"
        transform="translate(-119.125 -109.008)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.956299,
          strokeDasharray: "none",
        }}
        d="M414.261 1491.525h205.97v212.154h-205.97z"
        transform="translate(-119.125 -109.008)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.88299,
          strokeDasharray: "none",
        }}
        d="M184.982 1567.782h172.857v136.33H184.982z"
        transform="translate(-119.125 -109.008)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.87558,
          strokeDasharray: "none",
        }}
        d="M183.777 1413.269h172.859v122.856H183.777z"
        transform="translate(-119.125 -109.008)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.933,
          strokeDasharray: "none",
        }}
        d="M119.591 1201.379h64.335v275.734h-64.335z"
        transform="translate(-119.125 -109.008)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.933,
          strokeDasharray: "none",
        }}
        d="M183.821 1201.17H356.68v127.919H183.821z"
        transform="translate(-119.125 -109.008)"
      />
      <path
        style={{
          display: "inline",
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.891623,
          strokeDasharray: "none",
        }}
        d="M673.286 1217.79h258.62v83.034h-258.62z"
        transform="matrix(1.00188 0 0 1.06294 -120.759 -202.495)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.875671,
          strokeDasharray: "none",
        }}
        d="M403.295 1289.379h178.019v77.978H403.295z"
        transform="translate(-119.125 -109.008)"
      />
      <path
        style={{
          display: "inline",
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.832194,
          strokeDasharray: "none",
        }}
        d="M672.619 1289.209H932.02v77.365H672.619z"
        transform="matrix(.99999 0 0 1.00809 -119.114 -119.43)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.872946,
          strokeDasharray: "none",
        }}
        d="M581.315 1289.444h91.211v77.62h-91.211z"
        transform="translate(-119.125 -109.008)"
      />
      <path
        style={{
          display: "inline",
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.933,
          strokeDasharray: "none",
        }}
        d="M1042.324 1234.179h35.296v93.188h-35.296z"
        transform="translate(-119.125 -109.008)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.928142,
          strokeDasharray: "none",
        }}
        d="M478.492 780.265h127.084v173.281H478.492z"
        transform="translate(-119.125 -109.008)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.933,
          strokeDasharray: "none",
        }}
        d="M478.3 953.547h127.276v51.382H478.3z"
        transform="translate(-119.125 -109.008)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.933,
          strokeDasharray: "none",
        }}
        d="M478.3 1004.928h127.276v51.382H478.3z"
        transform="translate(-119.125 -109.008)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.933,
          strokeDasharray: "none",
        }}
        d="M478.3 1056.31h127.276v51.382H478.3z"
        transform="translate(-119.125 -109.008)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.933,
          strokeDasharray: "none",
        }}
        d="M478.3 1107.691h127.276v51.382H478.3z"
        transform="translate(-119.125 -109.008)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 1.34365,
          strokeDasharray: "none",
        }}
        d="M629.618 780.266v326.94h104.088V845.439h95.351v261.767h103.02v-326.94Z"
        transform="translate(-119.125 -109.008)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.935182,
          strokeDasharray: "none",
        }}
        d="M932.504 919.302h41.432v84.398h-41.432z"
        transform="translate(-119.125 -109.008)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.790816,
          strokeDasharray: "none",
        }}
        d="M808.504 753.799h123.573v26.467H808.504z"
        transform="translate(-119.125 -109.008)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.935182,
          strokeDasharray: "none",
        }}
        d="M733.706 845.439h41.432v84.398h-41.432z"
        transform="translate(-119.125 -109.008)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.773993,
          strokeDasharray: "none",
        }}
        d="M1606.784 1070.611h202.517v133.407h-202.517z"
        transform="translate(-119.125 -109.008)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.390458,
          strokeDasharray: "none",
        }}
        d="M1487.703 857.144h167.987v44.918h-167.987z"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.933,
          strokeDasharray: "none",
        }}
        d="M1082.189 778.432h272.324v101.219h-272.324z"
        transform="translate(-119.125 -109.008)"
      />
      <path
        d="M1133.798 918.667v263.901h91.482v-151.997h118.579v151.997h90.278v-263.9Z"
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.891959,
        }}
        transform="translate(-119.125 -109.008)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 1.09626,
          strokeDasharray: "none",
        }}
        d="M1292.191 1079.86h51.667v102.708h-51.667z"
        transform="translate(-119.125 -109.008)"
      />
      <g transform="translate(-119.125 -109.008)">
        <circle
          style={{
            fill: "#61e6eb",
            fillOpacity: 1,
            stroke: "#000",
            strokeWidth: 0.8713,
          }}
          cx={1167.377}
          cy={1285.764}
          r={53.821}
        />
      </g>
      <path
        d="M1191.814 1373.55a100.7 100.7 0 0 1-29.91 4.545 100.7 100.7 0 0 1-63.748-22.748v98.287h134.546z"
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.933,
        }}
        transform="translate(-119.125 -109.008)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.961697,
          strokeDasharray: "none",
        }}
        d="M1079.716 1507.509h78.463v72.942h-78.463z"
        transform="translate(-119.125 -109.008)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.933,
          strokeDasharray: "none",
        }}
        d="M1158.179 1507.701h173.363v72.75h-173.363z"
        transform="translate(-119.125 -109.008)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.950843,
          strokeDasharray: "none",
        }}
        d="M1079.331 1580.227h136.962v103.837h-136.962z"
        transform="translate(-119.125 -109.008)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.933,
          strokeDasharray: "none",
        }}
        d="M1331.613 1508.008h47.468v133.341h-47.468z"
        transform="matrix(.99937 0 0 1.06562 -118.36 -208.274)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 1.00396,
          strokeDasharray: "none",
        }}
        d="M1522.927 1507.741h185.452v142.085h-185.452z"
        transform="translate(-119.125 -109.008)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.933,
          strokeDasharray: "none",
        }}
        d="M1522.94 1507.731h50.871v36.457h-50.871z"
        transform="translate(-119.125 -109.008)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.933,
          strokeDasharray: "none",
        }}
        d="M1657.508 1613.369h50.871v36.457h-50.871z"
        transform="translate(-119.125 -109.008)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.960468,
          strokeDasharray: "none",
        }}
        d="M1707.954 1508.042h102.267v47.197h-102.267z"
        transform="matrix(.99633 0 0 1.00502 -112.474 -116.821)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.714195,
          strokeDasharray: "none",
        }}
        d="M1725.021 1554.86h85.439v67.251h-85.439z"
        transform="translate(-119.125 -109.008)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.933,
          strokeDasharray: "none",
        }}
        d="M1711.31 1661.314h98.868v43.938h-98.868z"
        transform="translate(-119.125 -109.008)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.933,
          strokeDasharray: "none",
        }}
        transform="translate(-120.712 -109.008)"
        d="M1437.385 1460.034h50.871v36.457h-50.871z"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.933,
          strokeDasharray: "none",
        }}
        d="M1755.681 1438.525h53.856v49.915h-53.856z"
        transform="translate(-119.125 -109.008)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.939094,
          strokeDasharray: "none",
        }}
        transform="translate(-119.125 -109.008)"
        d="M1755.671 1320.719h53.762V1420.9h-53.762z"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.933,
          strokeDasharray: "none",
        }}
        d="M1327.85 1287.748h85.203v166.258h-85.203z"
        transform="matrix(.9956 0 0 .99679 -112.163 -104.711)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.933,
          strokeDasharray: "none",
        }}
        d="M1496.508 1287.483h84.931v161.911h-84.931z"
        transform="matrix(.99977 0 0 1.02226 -117.077 -137.688)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.933,
          strokeDasharray: "none",
        }}
        d="M1661.569 1286.277h85.203v160.009h-85.203z"
        transform="matrix(.99977 0 0 1.03483 -118.732 -152.551)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.933,
          strokeDasharray: "none",
        }}
        d="M1328.371 1212.384h211.652v75.292h-211.652z"
        transform="translate(-119.125 -109.008)"
      />
      <path
        style={{
          fill: "#61e6eb",
          fillOpacity: 1,
          stroke: "#000",
          strokeWidth: 0.933,
          strokeDasharray: "none",
        }}
        d="M186.591 344.596h242.644v387.108H186.591z"
        transform="translate(-119.125 -109.008)"
      />
      <path
        style={{
          opacity: 1,
          fill: "#1a1a1a",
          stroke: "#000",
          strokeWidth: 1.85929,
          strokeDasharray: "1.85929,1.85929",
          strokeDashoffset: 0,
          markerStart: "url(#b)",
        }}
        d="m1455.037 1512.77 1.017 199.738"
        transform="matrix(.96364 0 0 1.06654 -60.298 -208.588)"
      />
      {/* geometricPrecision: otherwise small letters are spaced for their unzoomed size */}
      <g fill="#1a1a1a" textRendering="geometricPrecision">
        {mapLabels.map((label, i) => <Label key={i} {...label} />)}
      </g>
    </>
  )
}
