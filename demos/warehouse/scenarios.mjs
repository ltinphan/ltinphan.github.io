export const DURATION = 20;
export const PHASES = [0, 2.5, 5, 14, DURATION];

export const scenarios = [
  {
    id: "profiles",
    label: "Bó thanh dài",
    shortLabel: "Bó thanh",
    caption: "Cuối chuyền → khu lưu",
    kind: "Vận chuyển thanh dài",
    title: "Đưa bó Poly Wood vào kho",
    description: "Xe nâng gầm nhận cả giá đỡ để đưa bó thanh từ cuối chuyền đến ô bàn giao cạnh kệ dài.",
    color: 0x14806b,
    anchor: [-13.5, 5.7, -8],
    path: [[-13.5, 8.2], [-13.5, 5.3], [-13.5, 2.7], [-12.8, 0.1], [-12.8, -4.4]],
    steps: [
      ["Xác nhận bó", "Gom thanh cùng quy cách vào giá có điểm đỡ."],
      ["Nhận tải", "Xe nâng giá khỏi sàn ở điểm giao cuối chuyền."],
      ["Chuyển tới kho", "Xe chở nguyên bó qua lối nội bộ."],
      ["Bàn giao tại kệ", "Hạ giá ở ô nhận để kho tiếp nhận."],
    ],
  },
  {
    id: "coils",
    label: "Cuộn sợi",
    shortLabel: "Cuộn sợi",
    caption: "Khu gom cuộn → kho",
    kind: "Vận chuyển cuộn",
    title: "Chuyển cuộn sợi trên khay",
    description: "Khay có gối kê giữ cuộn ở tư thế ổn định trong suốt lượt chuyển từ khu gom cuộn vào kho.",
    color: 0x996744,
    anchor: [0.8, 5.7, -8],
    path: [[-2.3, 8.2], [-2.3, 4.7], [-1.1, 2.2], [0.8, 0.2], [0.8, -4.4]],
    steps: [
      ["Chọn đúng cuộn", "Đối chiếu màu và mã lô ở khu gom."],
      ["Nhận khay cuộn", "Xe nâng toàn bộ khay, giữ nguyên điểm kê."],
      ["Chuyển qua lối kho", "Cuộn nằm trên khay trong suốt lượt đi."],
      ["Đặt tại ô nhận", "Kho nhận cuộn tại vị trí đã chọn."],
    ],
  },
  {
    id: "cartons",
    label: "Thùng chuẩn",
    shortLabel: "Thùng",
    caption: "Kho thùng → bàn soạn",
    kind: "Cấp thùng cho bàn soạn",
    title: "Đưa thùng đến bàn soạn",
    description: "Xe nhận thùng ở ô gom trước kệ rồi chuyển đến bàn soạn của đơn xuất.",
    color: 0x426c9d,
    anchor: [13.4, 6.7, -8.5],
    path: [[13.1, -4.4], [13.1, -1.2], [12.2, 1.4], [13.1, 4.7], [13.1, 8.3]],
    steps: [
      ["Gọi thùng", "Xác định mã kiện cần cho đơn xuất."],
      ["Nhận thùng", "Xe nhận khay thùng ở ô gom trước kệ."],
      ["Đưa đến bàn soạn", "Xe di chuyển theo tuyến đã chọn."],
      ["Soạn đúng đơn", "Bàn soạn nhận kiện tại ô bàn giao."],
    ],
  },
];

export function phaseAt(time) {
  const index = PHASES.findIndex((end, index) => index > 0 && time < end);
  return index < 0 ? PHASES.length - 2 : index - 1;
}

export function ramp(time, start, end) {
  const p = Math.max(0, Math.min(1, (time - start) / (end - start)));
  return p * p * (3 - 2 * p);
}
