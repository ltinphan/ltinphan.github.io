---
layout: page
title: Physical AI — Semi-Humanoid Work
description: Semi-humanoid robot picking and carrying cartons in a warehouse — demonstrated in simulation; also working on locomotion and navigation for legged robots
img: assets/img/physical-ai-poster.jpg
importance: 1
category: work
related_publications: false
---

Physical AI is my humanoid work — a semi-humanoid mobile manipulator for warehouse carton handling, **demonstrated in simulation**. I am also currently working on locomotion and navigation for legged robots.

---

<div class="row">
    <div class="col-sm mt-3 mt-md-0">
        {% include figure.liquid loading="eager" path="assets/img/physical-ai-poster.jpg" title="Physical AI semi-humanoid robot holding a carton in a simulated warehouse" class="img-fluid rounded z-depth-1" %}
    </div>
</div>
<div class="caption">
    Semi-humanoid robot holding a carton with both grippers in a simulated warehouse.
</div>

The robot is a semi-humanoid mobile manipulator on a wheeled base, with two arms ending in two-finger grippers. Its task is to pick up a carton box from a table and carry it in a warehouse.

The demo below is a 3D simulation (148 seconds, silent), shown from three views at once — first-person head camera, bird's-eye view, and third-person follow camera — with a simulation clock. In the video the robot navigates the simulated warehouse, picks up the carton with both hands, and carries it away.

{% include video.liquid path="assets/video/physical-ai-warehouse-demo.mp4" poster="/assets/img/physical-ai-poster.jpg" class="w-100" controls="true" title="Physical AI — semi-humanoid robot carrying a carton in a simulated warehouse (simulation demo, no audio)" %}
