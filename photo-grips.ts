// Original JPEGs stay intact. Scene masks and contact points use a 2048 × 1152 board.
const shots = [
  [
    "Chisel down",
    1,
    848,
    692,
    1130,
    "M846 690L860 686L890 660L893 648L935 615Q942 587 962 576L963 566L1002 535Q977 534 971 512Q966 496 994 470L1048 397Q1064 376 1136 320Q1185 275 1210 264Q1227 258 1302 277L1359 291L1396 263L1413 249L1408 224L1439 207L1509 150L1529 151L1559 134Q1583 154 1596 181L1575 192L1580 203L1460 303L1460 312L1449 323Q1470 322 1514 339Q1540 344 1588 430L1689 589Q1740 672 1843 767L2048 919V1152H1783Q1658 998 1604 980Q1480 939 1404 825L1304 728Q1305 765 1300 800Q1295 844 1266 828L1224 792Q1193 785 1160 749Q1137 725 1141 692Q1108 733 1070 713Q1043 694 1048 633L1024 627L997 642L964 657L923 688L910 687L884 707L867 704Z",
  ],
  [
    "Broad grip",
    2,
    666,
    650,
    1290,
    "M665 649L706 630L707 621L754 598Q762 575 787 565L842 534Q812 519 823 491L846 455Q889 382 928 360L1037 290Q1078 250 1137 270L1315 324L1327 320L1337 310L1354 304Q1331 300 1343 288L1420 247L1502 216L1558 201L1575 220L1593 216Q1613 230 1627 275L1611 286L1611 298L1449 378Q1470 419 1504 450L1622 661Q1680 758 1770 834L2048 1010V1152H1588Q1514 1087 1484 1084Q1380 1069 1288 957L1203 849Q1161 857 1100 824Q1111 881 1069 909Q1023 941 982 850Q932 846 930 748Q855 790 865 697L865 627L817 645L782 642L724 664L715 659L688 670Z M1368 300L1511 227L1518 239L1386 298Z",
  ],
  [
    "Fine grip",
    3,
    709,
    647,
    1240,
    "M708 646L744 626L745 616L783 599Q792 575 817 563L874 530Q838 518 852 493Q907 406 937 389L1068 307Q1084 286 1167 308L1261 335L1294 320L1293 315L1533 207L1544 216L1553 211Q1567 228 1574 262L1557 272L1560 304L1412 392Q1440 435 1492 537L1571 668Q1621 771 1748 835L2048 996V1152H1627Q1535 1035 1452 1002Q1345 972 1250 837L1180 768Q1145 759 1103 730Q1125 796 1084 827Q1050 852 1020 791Q962 815 960 701Q881 734 899 671L909 609L837 637L802 636L760 656L751 652L728 664Z M1373 377L1545 273L1548 302L1384 388Z",
  ],
  [
    "Long reach",
    4,
    851,
    635,
    1120,
    "M850 634L881 616L883 610L919 594L946 565L1007 536Q968 523 993 490Q1060 404 1109 384L1186 340Q1206 316 1283 352L1353 381L1380 370L1390 357L1404 351Q1376 353 1395 341L1511 285L1589 261L1599 283L1618 277Q1636 287 1643 326L1620 337L1624 349L1474 424Q1514 432 1529 489L1602 643Q1666 796 1839 913L2048 1057V1152H1694Q1614 1032 1502 976Q1375 919 1320 815L1254 737Q1231 727 1205 708Q1237 807 1193 821Q1160 820 1143 780Q1086 816 1085 703Q1010 732 1015 665L1023 618L974 631L943 629L899 646L891 643L869 651Z M1411 344L1543 280L1550 295L1420 354Z",
  ],
  [
    "Sketch angle",
    5,
    704,
    617,
    1280,
    "M704 616L741 602L742 592L782 575L807 548L894 512Q850 504 875 473L933 393Q986 347 1066 297Q1090 284 1141 302L1276 354L1327 337L1342 327L1364 317Q1326 315 1352 305L1497 242Q1527 232 1552 261L1561 257L1578 309L1567 316L1559 324L1388 405L1446 500L1529 656Q1587 767 1711 833L2048 1010V1152H1667Q1518 974 1468 956Q1354 916 1258 812L1196 746L1093 690Q1147 762 1090 772Q1070 766 1050 746Q986 769 971 661Q912 710 906 652L913 592L830 615L793 613L752 629L744 627L722 634Z M1371 313L1479 254L1494 271L1374 325Z",
  ],
  [
    "Flat marker",
    6,
    870,
    603,
    1140,
    "M869 602L902 589L911 577L946 563L976 540L1037 509Q992 506 1028 471L1099 384L1214 308Q1233 284 1294 308L1405 363L1486 335L1500 329L1526 318Q1473 316 1501 305L1676 231Q1690 229 1699 253L1712 252L1738 309L1726 317L1730 329L1516 417L1581 580Q1662 794 1794 869L2048 1039V1152H1720Q1572 979 1510 970Q1440 943 1360 813L1277 718L1219 700Q1269 773 1220 800Q1194 800 1168 753Q1126 774 1110 670Q1055 700 1057 652L1063 587L1003 603L976 597L919 615L912 611L886 620Z M1510 320L1657 250L1664 269L1519 327Z",
  ],
] as const;
const adapted = [
  [59, 255],
  [685, 235],
  [63, 636],
  [688, 664],
  [50, 1077],
  [699, 1120],
];
export const photos = shots.map((s) => "Marker · " + s[0]);
export const variants = adapted.map((_, i) => "Studio cutout " + (i + 1));
const images = new Map(),
  loads = new Map();
let studioGripsPromise = null;
function loadStudioGrips() {
  if (!studioGripsPromise) {
    studioGripsPromise = (async () => {
      const im = new Image();
      im.src = "./studio-grips.png";
      await im.decode();
      return im;
    })().catch((err) => {
      studioGripsPromise = null;
      throw err;
    });
  }
  return studioGripsPromise;
}
export function loadGrip(name) {
  const i = photos.indexOf(name),
    j = variants.indexOf(name);
  if (i < 0 && j < 0) return Promise.resolve();
  if (!loads.has(name)) {
    const task = (async () => {
      const im =
        i >= 0
          ? await (async () => {
              const img = new Image();
              img.src = "./grip" + shots[i][1] + ".jpeg";
              await img.decode();
              return img;
            })()
          : await loadStudioGrips();
      const c = document.createElement("canvas"),
        ctx = c.getContext("2d");
      if (i >= 0) {
        const [, , x, y, width, mask] = shots[i];
        const scale = 1024 / width;
        c.width = Math.ceil((2056 - x) * scale);
        c.height = Math.ceil(1152 * scale);
        ctx.scale(scale, scale);
        ctx.translate(8 - x, 0);
        ctx.clip(new Path2D(mask), "evenodd");
        ctx.drawImage(im, 0, 0, 2048, 1152);
        images.set(name, { c, x: 8 * scale, y: y * scale, k: 312 / 1024 });
      } else {
        const [x, y] = adapted[j],
          u = (j % 2) * 627,
          v = Math.floor(j / 2) * 418;
        c.width = 627;
        c.height = 418;
        ctx.drawImage(im, u, v, 627, 418, 0, 0, 627, 418);
        images.set(name, { c, x: x - u, y: y - v, k: 0.57 });
      }
    })().catch((err) => {
      loads.delete(name);
      throw err;
    });
    loads.set(name, task);
  }
  return loads.get(name);
}
// Position each cuff in its own forearm coordinates. The far end stays outside the frame.
const wrists = [
  [0.72, 227, -123, 48],
  [0.62, 240, -76, 50],
  [0.61, 233, -72, 44],
  [0.69, 230, -81, 41],
  [0.58, 233, -59, 39],
  [0.74, 228, -82, 40],
  [0.63, 167, -98, 68],
  [0.62, 175, -81, 61],
  [0.61, 179, -84, 56],
  [0.62, 165, -99, 67],
  [0.5, 176, -77, 65],
  [0.77, 145, -117, 63],
];
let sleevePaths = null;
function getSleevePaths() {
  if (!sleevePaths) {
    sleevePaths = {
      shape: new Path2D(
        "M11 -42Q36 -52 82 -51Q176 -71 360 -77L12000 -110V125L358 81Q240 78 161 63Q82 60 55 48L10 39Z",
      ),
      crease: new Path2D(
        "M36 -45Q58 -21 122 -24Q66 -20 36 -36M40 45Q78 11 153 25Q96 20 63 51",
      ),
      cuff: new Path2D(
        "M0 -49Q14 -55 37 -48Q46 -9 38 48Q27 54 0 49Q-9 6 0 -49Z",
      ),
      stitch: new Path2D("M4 -45Q-4 10 4 46M33 -46Q41 -8 34 47"),
    };
  }
  return sleevePaths;
}
function sleeve(ctx, color, r) {
  const { shape, crease, cuff, stitch } = getSleevePaths();
  function textile(path, light) {
    ctx.fillStyle = color;
    ctx.fill(path);
    ctx.save();
    ctx.shadowColor = "transparent";
    const gradient = ctx.createLinearGradient(0, -58, 0, 62);
    for (const [at, opacity] of [
      [0, -0.3],
      [0.19, 0.09],
      [0.32, light],
      [0.66, -0.05],
      [0.89, -0.42],
      [1, -0.56],
    ])
      gradient.addColorStop(
        at,
        opacity > 0
          ? "rgba(255,255,255," + opacity + ")"
          : "rgba(0,0,0," + -opacity + ")",
      );
    ctx.fillStyle = gradient;
    ctx.fill(path);
    ctx.restore();
  }
  ctx.scale(r / 50, r / 50);
  textile(shape, 0.14);
  ctx.shadowColor = "transparent";
  ctx.fillStyle = "#0003";
  ctx.fill(crease);
  ctx.shadowColor = "#0b101850";
  ctx.shadowOffsetX = 2;
  ctx.shadowOffsetY = 2;
  ctx.shadowBlur = 3;
  textile(cuff, 0.2);
  ctx.shadowColor = "transparent";
  ctx.lineWidth = 0.8;
  ctx.strokeStyle = "#ffffff4d";
  ctx.setLineDash([2, 2]);
  ctx.stroke(stitch);
}
export function paintGrip(ctx, name, lift, color) {
  const photo = images.get(name);
  if (!photo) return false;
  const { c, x, y, k } = photo;
  ctx.shadowColor = "#21161c33";
  ctx.shadowBlur = 3 + lift * 9;
  ctx.shadowOffsetY = 3 + lift * 8;
  const [angle, u, v, r] =
    wrists[
      photos.includes(name) ? photos.indexOf(name) : 6 + variants.indexOf(name)
    ];
  ctx.save();
  if (color) {
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.rect(-2000, -2000, 2000 + u + 29, 4000);
    ctx.clip();
    ctx.rotate(-angle);
  }
  ctx.drawImage(c, -x * k, -y * k, c.width * k, c.height * k);
  ctx.restore();
  if (color) {
    ctx.save();
    ctx.rotate(angle);
    ctx.translate(u, v);
    sleeve(ctx, color, r);
    ctx.restore();
  }

  return true;
}
export async function prepareGrips(board) {
  const names = new Set([
    board.profile,
    ...board.items.map((o) => o.penStyle?.profile),
  ]);
  await Promise.all([...names].map(loadGrip));
}
