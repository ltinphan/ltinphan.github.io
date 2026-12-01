---
layout: teaching-lab
title: "Chương 6 · Lập lộ trình và ra quyết định"
description: Lập lộ trình di chuyển · Đại học
permalink: /teaching/lap-lo-trinh-di-chuyen/chuong-6/
course_slug: lap-lo-trinh-di-chuyen
chapter_number: 6
lang: vi
---

Xe A cần sang trái để đi đúng tuyến. Xe B đang tiến đến từ phía sau trên làn đích. Trước khi yêu cầu chuyển làn, hãy tính xem khoảng hở còn lại là bao nhiêu. Trong bài thứ hai, xe phải giảm tốc để dừng trước vạch. Cả hai bài đều có thể làm trực tiếp trên trình duyệt.

## Bài 1 · Khoảng hở khi chuyển làn

Chọn **Mặc định**. A chạy 8 m/s, B chạy 12 m/s, khoảng hở sau ban đầu 22 m. Sau 2.0 s, hở còn 14 m, đạt ngưỡng 12 m của bài. Giữ các tham số còn lại và chọn **Xe B nhanh**. Với B chạy 15 m/s, hở nhỏ nhất giảm còn 8 m. Kéo thanh thời gian để đọc khoảng hở khi hai xe tiến gần nhau.

Chọn **Dữ liệu cũ** để thử tuổi dữ liệu 0.8 s với ngưỡng 0.5 s. Phép tính hở vẫn dùng các giá trị đã nhập, còn chính sách yêu cầu dữ liệu mới. Sau đó chọn **Khóa làn** và thử bật cả hai điều kiện. Đọc lý do từ chối hiện trên màn hình. Bài này xét theo thứ tự tuổi dữ liệu, quyền dùng làn, rồi khoảng hở sau.

Trong mô hình, A và B giữ vận tốc dọc không đổi. Hở sau được đo giữa hai mép xe theo phương dọc. Vì hở thay đổi tuyến tính theo thời gian, hở nhỏ nhất trên khoảng dự báo nằm ở một trong hai đầu mút. Chuyển động sang làn trên hình minh họa kết quả của phép kiểm. Trước khi cho xe sang làn thật còn cần xét xe phía trước, vùng quét của thân xe và giới hạn lái.

## Bài 2 · Quãng dừng và độ trễ

Mép trước xe cách vạch 18 m, yêu cầu chừa 2 m. Xe chạy 8 m/s và giảm tốc đều 3 m/s² sau khoảng trễ. Tính quãng đường xe đi trong lúc trễ, rồi cộng quãng đường từ lúc bắt đầu giảm tốc đến khi đứng yên.

| Cấu hình  | Quãng dừng theo mô hình | Mép trước còn cách vạch | Kết quả                                 |
| --------- | ----------------------: | ----------------------: | --------------------------------------- |
| Trễ 0.5 s |                 14.67 m |                  3.33 m | Đủ khoảng chừa 2 m                      |
| Trễ 0.8 s |                 17.07 m |                  0.93 m | Dừng trước vạch nhưng thiếu khoảng chừa |

Chạy hai lượt rồi xem phần diện tích dưới đường vận tốc. Với mức giảm tốc giữ nguyên, xe đi thêm 2.4 m trong 0.3 s trễ bổ sung. Mô hình giả định mặt đường phẳng và giảm tốc đều. Độ bám, độ dốc và độ giật cần được xét trong một bài thử khác.

## Video và tài liệu

- [Nghiên cứu guided branching](https://arxiv.org/abs/2003.02746) và [video của nhóm tác giả](https://www.youtube.com/watch?v=jn7iDExeffI). Đọc riêng phần thử với dữ liệu cảm biến ghi từ xe thật và phần mô phỏng tương tác.
- [Video nghiên cứu CARLA](https://www.youtube.com/watch?v=Hp8Dz-Zek2E) và [các kịch bản giao thông trong bộ đánh giá CARLA](https://leaderboard.carla.org/scenarios/). Dùng một cảnh làm đề bài kiểm thử mới.
- [Xe tự hành Waymo trên đường phố San Francisco](https://www.youtube.com/watch?v=2CVInKMz9cA). Chọn một đoạn có người hoặc xe khác, ghi chuyển động nhìn thấy rồi nêu dữ liệu cần có để giải thích quyết định.
- [Tài liệu kiến trúc lập kế hoạch của Autoware](https://docs.autoware.org/main/design/autoware-architecture-v1/components/planning/) và [tài liệu mô-đun chuyển làn](https://autowarefoundation.github.io/autoware_universe/main/planning/behavior_path_planner/autoware_behavior_path_lane_change_module/). So sánh các phép kiểm trong tài liệu với phạm vi bài mô phỏng.

## Báo cáo thực hành

Nộp bảng ghi đầu vào, quyết định, khoảng hở hoặc quãng dừng và lý do. Giữ một lượt chưa đạt và dùng ảnh chụp để giải thích. Đề xuất thêm một ca thử có thể tái hiện, chẳng hạn B tăng tốc trong lúc A đã bắt đầu sang làn. Ghi rõ cần bổ sung dữ liệu hoặc mô hình gì để thực hiện phép thử đó.
