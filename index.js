import spidermanFalling from "./spiderman-falling.js";

const colors = ['rgba(255, 0 , 0, 1)', 'rgba(255, 127, 0, 1)', 'rgba(255, 255, 0, 1)', 'rgba(0, 255, 0, 1)', 'rgba(0, 0, 255, 1)', 'rgba(75, 0, 130, 1)', 'rgba(148, 0, 211, 1)'];
let animationId;
let timeElapsed = 0;
let particlesArray = [];
let maxParticles = 5000;
let trailAlpha = 0.05;
let backgroundEle = document.getElementById("background");
let backgroundImage;
let backgroundColor = "black";
let audio = document.getElementById("magicNumber");

//region setup
const canvas = document.getElementById('canvas');
const context = canvas.getContext('2d');

init(0.05);

//endregion

function init(alpha) {
    canvas.height = 1080;
    canvas.width = 1920;

    //Animatie
    canvas.style.transition = "none";
    canvas.style.opacity = "0";
    setTimeout(() => {
        canvas.style.transition = "1s all ease";
        canvas.style.opacity = "1";
    }, 100);

    //Reset
    trailAlpha = alpha;
    particlesArray = [];
}

//region particles
class LetterParticle {
    constructor(text, color, fontSize, timeToLive = 10, x, y, endPosition, timeToMove = 3, growing = false, strokeColor = "black") {
        this.text = text;
        this.color = color;
        this.x = x;
        this.y = y;
        this.endPosition = endPosition;
        this.timeToMove = timeToMove;
        this.timeToLive = timeToLive;
        this.growing = growing;
        if (growing) {
            this.maxSize = fontSize;
            this.fontSize = 0;
        } else {
            this.fontSize = fontSize;
        }
        this.alpha = 0.01;
        this.strokeColor = strokeColor;
    }

    update() {
        if (timeElapsed > this.timeToMove && this.endPosition) {
            if(this.x !== this.endPosition.x) {
                //Bereken het verschil tussen de base positie en huidige positie en beweeg terug met een snelheid van 1/20 van de afstand per frame
                let dx = this.x - this.endPosition.x;
                this.x -= dx/20;
            }
            if(this.y !== this.endPosition.y) {
                let dy = this.y - this.endPosition.y;
                this.y -= dy/20;
            }
        }

        if (timeElapsed > this.timeToLive) {
            this.alpha -= 0.02;
        }
        else if (Math.abs(this.alpha - 1) > 0.01) {
            this.alpha+=0.02;
        }

        if (this.fontSize < this.maxSize && this.growing) {
            this.fontSize += 10;
        }
    }

    moveTo(x, y) {
        this.endPosition.x = x;
        this.endPosition.y = y;
    }

    draw() {
        context.save();
        context.font = this.fontSize + "px Eras ITC";
        //Stroke width
        context.lineWidth = this.fontSize / 100;
        context.fillStyle = this.color;
        context.strokeStyle = this.strokeColor; //"#313131";
        context.strokeText(this.text, this.x - this.fontSize / 4, this.y + this.fontSize / 4)
        context.fillText(this.text, this.x - this.fontSize / 4, this.y + this.fontSize / 4);
        context.restore();
    }
}
let explosion = false;
class VortexParticle {
    constructor(distanceFromCenter) {
        this.centerX = canvas.width / 2;
        this.centerY = canvas.height / 2;
        //this.size = Math.random() * 1.5 + 2;
        this.size = 7;
        this.color = Math.random() > 0.5 ? "Black" : "black";
        this.alpha = 0.5;
        this.velocity = 0.13;
        this.radians = Math.PI * 0.5;
        this.distanceFromCenter = distanceFromCenter;
        this.x = this.centerX + Math.cos(this.radians) * this.distanceFromCenter;
        this.y = this.centerY + Math.sin(this.radians) * this.distanceFromCenter;
        this.lastPoint = {x: this.x, y: this.y};
        this.rotation = 0;
    }


    update() {
        //Haal deze weg voor het val effect
        this.lastPoint = {x: this.x, y: this.y};
        this.radians -= this.velocity;

        //De chaotische bewegingen geven het tekeneffect
        if (Math.random() > 0.5) {
            this.radians -= 0.02;
        }

        if (this.distanceFromCenter > 5) {
            this.distanceFromCenter -= this.velocity * 80;
        }
        this.x = this.centerX + Math.cos(this.radians) * this.distanceFromCenter;
        this.y = this.centerY + Math.sin(this.radians) * this.distanceFromCenter;
        //if (timeElapsed > 5) {
        if(explosion) {
            this.distanceFromCenter += 40;
        }
    }

    draw() {
        context.save();
        context.translate(canvas.width / 2, canvas.height / 2);
        context.rotate(this.rotation * Math.PI / 180);
        context.translate(-canvas.width / 2, -canvas.height / 2);
        context.beginPath();
        context.strokeStyle = this.color;
        context.lineWidth = this.size;
        context.moveTo(this.lastPoint.x, this.lastPoint.y);
        context.lineTo(this.x, this.y);
        context.stroke();
        context.closePath();
        context.restore();
    }
}

let corners = 10;
let angle = 2 * Math.PI / corners;
let rotationVelocity = 0.05;

class NonagonParticle {
    constructor(x, y, size, color, rotate = true, scale = {x: 1, y: 1}, alpha = 1) {
        this.x = x;
        this.y = y;
        this.maxSize = size;
        this.size = 1;
        this.color = color;
        this.alpha = alpha;
        this.rotation = 0;
        this.rotate = rotate;
        this.scale = scale;
    }

    update() {
        if (this.size < this.maxSize) {
            this.size += 25;
        }

        this.rotation += rotationVelocity;
    }

    draw() {
        context.save();
        if (this.rotate) {
            //Verander het middelpunt van het document
            context.translate(this.x, this.y);
            //Draai het canvas met het middelpunt in het midden
            context.rotate(this.rotation * Math.PI / 180);
            //Verander het middelpunt terug zodat je geen lijnen tekent op een gedraaid canvas
            context.translate(-this.x, -this.y);
        }
        context.scale(this.scale.x, this.scale.y);
        context.beginPath();
        context.lineWidth = 3;
        context.strokeStyle = this.color;
        for (let i = 0; i < corners; i++) {
            context.lineTo(1 / this.scale.x * this.x + this.size * Math.cos(angle * i), 1 / this.scale.y * this.y + this.size * Math.sin(angle * i));
        }
        context.closePath();
        context.stroke();
        context.restore();
    }
}

class WebParticle {
    constructor(startX, startY, color, index, rotate = true, scale = {x: 1, y: 1}, alpha = 1) {
        this.index = index;
        this.startX = startX;
        this.startY = startY;
        this.endX = 0;
        this.endY = 0;
        this.length = 0;
        this.color = color;
        this.alpha = alpha;
        this.rotate = rotate;
        this.rotation = 0;
        this.scale = scale;
    }

    update() {
        if (this.length < 1200) {
            this.length += 25;
        }
        this.endX = this.startX + this.length * Math.cos(angle * this.index);
        this.endY = this.startY + this.length * Math.sin(angle * this.index);

        //angle++;
        this.rotation += rotationVelocity;
    }

    draw() {
        context.save();
        if (this.rotate) {
            context.translate(this.startX, this.startY);
            context.rotate(this.rotation * Math.PI / 180);
            context.translate(-this.startX, -this.startY);
        }
        context.scale(this.scale.x, this.scale.y);
        context.beginPath();
        context.lineWidth = 5;
        context.strokeStyle = this.color;
        context.moveTo(1 / this.scale.x * this.startX, 1 / this.scale.y * this.startY);
        //context.lineTo(this.scale.x * this.endX, this.scale.y * this.endY);
        context.lineTo(this.endX, this.endY);
        //console.log(1/ this.scale.y * this.endY);
        context.closePath();
        context.stroke();
        context.restore();
    }
}

class CircleParticle {
    constructor(x, y, strokeColor, size, growSize, fillColor, endPosition = null, startAngle = 0, endAngle = Math.PI * 2, scale = {x: 1, y: 1}, src = null) {
        this.x = x;
        this.y = y;
        this.strokeColor = strokeColor;
        this.size = size;
        this.growSize = growSize;
        this.fillColor = fillColor;
        this.endPosition = endPosition;
        this.startAngle = startAngle;
        this.endAngle = endAngle;
        this.scale = scale;
        if (src !== null) {
            this.image = new Image();
            this.image.src = src;
        }
        this.alpha = 1;
    }

    update() {
        if (this.growSize && this.size < this.growSize) {
            this.size += 10;
        }
        if (this.endPosition) {
            if (this.x < this.endPosition.x) {
                this.x += this.endPosition;
            } else if (this.x > this.endPosition.x) {
                this.x -= 5;
            }
            if (this.y < this.endPosition.y) {
                this.y += 5;
            } else if (this.y > this.endPosition.y) {
                this.y -= 5;
            }
        }
    }

    draw() {
        context.save();
        context.scale(this.scale.x, this.scale.y);
        context.beginPath();
        context.arc(1 / this.scale.x * this.x , 1 / this.scale.y * this.y, this.size, this.startAngle, this.endAngle);
        if (this.strokeColor) {
            context.strokeStyle = this.strokeColor;
            context.stroke();
        }
        if (this.fillColor) {
            context.fillStyle = this.fillColor;
            context.fill();
        }
        if (this.image) {
            context.clip();
            context.drawImage(this.image, 1 / this.scale.x * this.x, 1 / this.scale.y * this.y);
        }
        context.restore();
    }
}

let closing = false;
class EyeParticle{
    constructor(x, y, size, fillColor,  reversed = false) {
        this.x = x;
        this.y = y;
        this.size = size;
        this.fillColor = fillColor;
        this.startAngle = Math.PI / 1.9;
        this.endAngle = Math.PI / 1.75;
        // Math.PI / 8, 1.3 * Math.PI
        this.reversed = reversed;
        this.alpha = 1;
    }
    update() {
        /*
        if (timeElapsed % 4 !== 0) {
            if(this.startAngle > Math.PI / 8) {
                this.startAngle-=0.04;
            }
            //Endangle moet 50% sneller zijn
            if(this.endAngle < 1.2 * Math.PI) {
                this.endAngle+=0.06;
            }
        }
        else {
            if(this.startAngle < Math.PI / 1.9) {
                this.startAngle+=0.04;
            }
            if(this.endAngle > Math.PI / 1.75) {
                this.endAngle-=0.06;
            }
        }
         */
        if(!closing) {
            if(this.startAngle > Math.PI / 8) {
                this.startAngle-=0.04;
            }
            //Endangle moet 50% sneller zijn
            if(this.endAngle < 1.2 * Math.PI) {
                this.endAngle+=0.06;
            }
        }
        else {
            if(this.startAngle < Math.PI / 1.9) {
                this.startAngle+=0.04;
            }
            if(this.endAngle > Math.PI / 1.75) {
                this.endAngle-=0.06;
            }
        }
    }
    draw() {
        context.save();
        if (this.reversed) {
            context.translate(this.x, this.y);
            context.scale(-1, 1);
            context.translate(-this.x, -this.y);
        }
        context.beginPath();
        context.arc(this.x, this.y, this.size, this.startAngle, this.endAngle);
        context.fillStyle = this.fillColor;
        context.fill();
        context.restore();
    }
}

class PuddleParticle {
    constructor(x, y, color, size, velocity = {x: 0, y: 0}) {
        this.x = x;
        this.y = y;
        this.color = color;
        this.size = size;
        this.alpha = 1;
    }
    update() {
        /*
        this.x+=this.velocity.x;
        this.y+=this.velocity.y;
         */
        let dx;
        let dy;
        if(this.x !== canvas.width / 2) {
            dx = this.x - canvas.width / 2;
            this.x -= Math.random() * dx/10;
        }
        if(this.y !== canvas.height / 2) {
            dy = this.y - canvas.height / 2;
            this.y -= Math.random() * dy/10;
        }
        if(dx > -75 && dx < 75 && dy > -75 && dy < 75 && this.size > 101) {
            this.size-=5;
        }
    }
    draw() {
        context.beginPath();
        context.fillStyle = this.color;
        //context.strokeStyle = "black"
        //context.rect(this.x, this.y, this.size, this.size);
        context.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        context.closePath();
        context.fill();
        //context.stroke();
    }
}

class LineParticle {
    constructor(x, y, size, strokeColor, direction = {x: 0, y: 0}, timeToLive = 10, rising = false) {
        this.x = x;
        this.y = y;
        this.startX = x;
        this.startY = y;
        this.size = size;
        this.strokeColor = strokeColor;
        this.direction = direction;
        this.timeToLive = timeToLive;
        this.rising = rising;
        this.alpha = 1;
    }
    update() {
        if (timeElapsed > this.timeToLive) {
            if(this.startX !== this.direction.x) {
                let dx = this.startX - this.direction.x;
                this.startX -= dx/8;
            }
            if(this.startY !== this.direction.y) {
                let dy = this.startY - this.direction.y;
                this.startY -= dy/8;
            }
            this.alpha-=0.005;
        }
        else {
            if(this.x !== this.direction.x) {
                let dx = this.x - this.direction.x;
                this.x -= dx/21;
            }
            if(this.y !== this.direction.y) {
                let dy = this.y - this.direction.y;
                this.y -= dy/21;
            }
        }

        if (this.rising) {
            this.startY-=8;
            this.y-=8;
            this.direction.y-=8;

            if(this.y < 0) {
                this.startY = canvas.height;
                this.y = canvas.height;
                this.direction.y = canvas.height;
            }
        }
    }
    draw() {
        context.save();
        context.beginPath();
        context.lineWidth = this.size;
        context.strokeStyle = this.strokeColor;
        context.moveTo(this.startX, this.startY);
        context.lineTo(this.x, this.y);
        context.closePath();
        context.stroke();
        context.restore();
    }
}

let falling = false;
class BallParticle {
    constructor(x, y, size, fillColor, yFloor, rising = false, circlePoint = null) {
        this.x = x;
        this.y = y;
        this.size = size;
        this.fillColor = fillColor;
        this.alpha = 1;
        this.yFloor = yFloor;
        //this.yFloor = y + 500;
        this.velocity = {x: 0, y: (yFloor - y) / 500};
        //this.maxVelocity = 10;
        this.rising = rising;
        this.circlePoint = circlePoint;
        this.radians = Math.random() * Math.PI * 2;
    }

    update() {
        if(this.circlePoint !== null) {
            this.radians += 0.03;
            this.y += 13;
            this.x = this.circlePoint + Math.cos(this.radians) * 175;
        }
        else if (!this.rising) {
            this.y += this.velocity.y;
            if (this.velocity.y <= 0) {
                this.velocity.y+=2.5;
            }
            else {
                this.velocity.y = this.velocity.y * 1.15;
            }
            //if(this.velocity.y > this.maxVelocity) {this.velocity.y = this.maxVelocity}
            //if(this.velocity.x > this.maxVelocity) {this.velocity.x = this.maxVelocity}
        }
        else {
            this.y -= 17;
        }

        if(!falling && !this.rising && this.circlePoint === null) {
            this.x+=this.velocity.x;

            //Floor detection
            let dy = this.yFloor - this.y;
            let distance = Math.sqrt(dy * dy);
            if (distance < this.size) {
                this.velocity.y = -30;
                this.velocity.x = -3.7;
                if(this.fillColor === "red") {

                    context.translate(canvas.width / 2, canvas.height / 2);
                    context.scale(1.025, 1.025);
                    context.translate(-canvas.width / 2, -canvas.height / 2);

                    setTimeout(() => {
                        context.setTransform(1, 0, 0, 1, 0, 0);
                    },200);

                }
            }
        }

        if(this.x < 0 - this.size) {
            this.x = canvas.width + this.size;
        }
    }

    draw() {
        context.save();
        context.beginPath();
        context.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        context.lineWidth = 3;
        context.strokeStyle = "black";
        context.stroke();
        context.fillStyle = this.fillColor;
        context.fill();
        context.restore();
    }
}

class ImageParticle {
    constructor(x,y, src, scale = {x: 1, y: 1}, velocity = {x:0, y:0}, endPosition) {
        this.x = x;
        this.y = y;
        this.scale = scale;
        this.velocity = velocity;
        this.endPosition = endPosition;
        this.alpha = 1;
        this.image = new Image();
        this.image.src = src;
    }
    update() {
        if(this.endPosition) {
            if(this.x !== this.endPosition.x) {
                let dx = this.x - this.endPosition.x;
                this.x -= dx/50;
            }
            if(this.y !== this.endPosition.y) {
                let dy = this.y - this.endPosition.y;
                this.y -= dy/50;
            }
            //Hover effect
            if (Math.abs(this.y - this.endPosition.y) < 5) {
                this.endPosition.y -= Math.random() * 20 + Math.random() * -20;
            }
        }
        else {
            this.x += this.velocity.x;
            this.y += this.velocity.y;
        }
    }
    draw() {
        context.save();
        context.scale(this.scale.x, this.scale.y);
        context.drawImage(this.image, 1 / this.scale.x * this.x, 1 / this.scale.y * this.y);
        context.restore();
    }
}

class StarParticle {
    constructor() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.size = Math.random() * 2;
        this.maxSize = this.size * 2;
        this.color = "white";
        this.growing = Math.random() > 0.5;
        this.alpha = 0.0025;
    }

    update() {
        if (this.alpha !== 1) {
            this.alpha+=0.0025;
        }
        if (this.growing) {
            this.size += 0.1;
            if (this.size >= this.maxSize) {
                this.growing = false;
                this.size = this.maxSize;
            }
        } else {
            this.size -= 0.1;
            if (this.size <= 0) {
                this.growing = true;
                this.size = 0.1;
            }
        }
    }

    draw() {
        context.beginPath();
        context.fillStyle = this.color;
        context.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        context.fill();
    }
}
//endregion

//region functions
setInterval(timer, 1000);
function timer() {
    timeElapsed++;
}

function initOutro() {
    switch(selectedScene) {
        case 0:
            scene0();
            break;
        case 1:
            scene1();
            break;
        case 2:
            scene2();
            break;
        case 3:
            scene3();
            break;
       case 4:
           scene4();
           break;
        case 5:
            scene5();
            break;
        case 6:
            scene6();
            break;
        default:
            break;
    }
/*
    setTimeout(() => {
        audio.play();
    }, 2500);
    setTimeout(() => {
        scene1();
    }, 5000);
    setTimeout(() => {
        scene2();
    }, 20000);
    setTimeout(() => {
        scene3();
    }, 27000)
 */


}

function clearScene(color, image, alpha) {
    //Reset de zoom
    clearInterval(zoomTimer);
    clearInterval(spinTimer);
    clearInterval(angleTimer);
    context.setTransform(1, 0, 0, 1, 0, 0);
    trailAlpha = alpha;
    backgroundColor = color;
    backgroundImage = image;
    particlesArray = [];
    timeElapsed = 0;
    //Reset particle instellingen
    explosion = false;
    closing = false;
    falling = false;
    corners = 10;
    angle = 2 * Math.PI / corners;
}

function scene0() {
    clearScene("black", null, 1);
    particlesArray.push(new LetterParticle("directed by JON WATTS", "white", 60, 5, canvas.width / 3, canvas.height / 2));

    setTimeout(() => {
        particlesArray.push(new CircleParticle(canvas.width / 2, canvas.height / 2, null,1, canvas.width, "#fff5e1"));
    }, 3000);
    setTimeout(() => {
        audio.play();
    }, 2500);
    setTimeout(() => {
        scene1();
    }, 5000);
}

function scene1() {
    clearScene("#fff5e1", null, 0.08);

    //Credit text
    particlesArray.push(new LetterParticle("written by CHRIS MCKENNA & ERKIC SOMMERS", "#22262B", 60, 2.5, canvas.width / 25, canvas.height / 15 * 14));

    //Vortex particles
    let particleTimer = setInterval(spawnParticle, 10);
    function spawnParticle() {
        Math.random() > 0.33 ? particlesArray.push(new VortexParticle(canvas.height + 300)) :
            Math.random() > 0.5 ? particlesArray.push(new VortexParticle(canvas.height + 150)) : particlesArray.push(new VortexParticle(canvas.height))
        if (particlesArray.length > 250) {
            clearInterval(particleTimer);
        }
    }

    setTimeout(() => {
        explosion = true;
        let size = 0;
        for (let i = 0; i < 12; i++) {
            size += 100;
            particlesArray.push(new WebParticle(canvas.width / 2, canvas.height / 2, "black", i))
            particlesArray.push(new NonagonParticle(canvas.width / 2, canvas.height / 2, size, "black"));
        }
        particlesArray.push(new LetterParticle("3", "red", 650, 30, canvas.width / 2, canvas.height / 1.8, null, null, false));
        particlesArray.push(new LetterParticle("3", "red", 650, 30, canvas.width / 2, canvas.height / 1.8, {
            x: canvas.width / 4 * 3,
            y: canvas.height / 1.8
        }, 7, false));
        particlesArray.push(new LetterParticle("3", "red", 650, 30, canvas.width / 2, canvas.height / 1.8, {
            x: canvas.width / 4,
            y: canvas.height / 1.8
        }, 7, false));
        setTimeout(() => {
            particlesArray.push(new LetterParticle("produced by KEVIN FEIGE, p.g.a.", "#22262B", 60, 9, canvas.width / 25, 75));
            //Credit text
        }, 2000);
        setTimeout(() => {
            trailAlpha = 0.4;
            zoomCanvas(1, 5, 0.02);
            setTimeout(() => {
                scene2();
                //New scene
            }, 2000);
            //Zooming in
        }, 7500);
        //Web explosion
    }, 5500);
}

function scene2() {
    clearScene("red", null, 0.5);

    /*
    let size = 0;
    for (let i = 0; i < 12; i++) {
        size += 100;
        particlesArray.push(new WebParticle(canvas.width / 2, canvas.height / 2, "black", i))
        particlesArray.push(new NonagonParticle(canvas.width / 2, canvas.height / 2, size, "black"));
    }
     */

    particlesArray.push(new EyeParticle(canvas.width / 3, canvas.height / 2.75, 250, "white", false));
    particlesArray.push(new EyeParticle(canvas.width / 3 * 2, canvas.height / 2.75, 250,"white", true));

    particlesArray.push(new LetterParticle("based on the comic book by STAN LEE", "white", 60, 2.5, canvas.width / 3.5, canvas.height / 15 * 14));

    setTimeout(() => {
        closing = true;
        setTimeout(() => {
            particlesArray = [];
            let size = 200;
            for (let y = 0; y < canvas.height; y++) {
                if (Number.isInteger(y / size)) {
                    for (let x = 0; x < canvas.width; x++) {
                        if(Number.isInteger(x / size)) {
                            particlesArray.push(new PuddleParticle(x, y, "red", size,{x: 0, y: Math.random() * 2.5 + 10}));
                            backgroundColor = "#fff5e1";
                        }
                    }
                }
            }
            setTimeout(() => {
                scene3();
            }, 2000)
        }, 1000);
    },3000);
}

function scene3() {
    clearScene("#fff5e1", null, 0.4);

    /*
    //Zooming effect
    for(let i = 1000; i<11000; i+=1000) {
        setTimeout(() => {
            context.translate(canvas.width / 2, canvas.height / 2);
            context.scale(1.02, 1.02);
            context.translate(-canvas.width / 2, -canvas.height / 2);
        }, i);

        setTimeout(() => {
            context.setTransform(1, 0, 0, 1, 0, 0);
        },i+500);
    }

     */

    createGrid(canvas.height / 2, 9, 200, 1000, 150, 14.1);

    particlesArray.push(new BallParticle(canvas.width / 2, canvas.height / 2, 100, "red", canvas.height / 3 * 2.8));
    particlesArray.push(new BallParticle(canvas.width / 3.5, -150, 75, "blue", canvas.height / 4 * 3));
    particlesArray.push(new BallParticle(canvas.width / 5 * 4, -150, 90, "green", canvas.height / 3 * 2.4));
    particlesArray.push(new BallParticle(canvas.width / 5 * 3.1, -150, 50, "purple", canvas.height / 4 * 2.2));
    particlesArray.push(new BallParticle(canvas.width / 8, -150, 60, "yellow", canvas.height / 4 * 2.4));

    setTimeout(() => {
        falling = true;
        setTimeout(() => {
            scene4();
        }, 1000);
    }, 9800);

    particlesArray.push(new LetterParticle("executive producer VICTORIA ALONSO", "#22262B", 60, 3, canvas.width / 25, 75))
    setTimeout(() => {
        particlesArray.push(new LetterParticle("executive producer AVI ARAD", "#22262B", 60, 7, canvas.width / 1.9, 75));
    }, 4000);
}

function scene4() {
    clearScene("#fff5e1", null, 0.5);

    createGrid(0, 40, canvas.height / 5, 0, canvas.height / 5, 0, true);
    particlesArray.push(new BallParticle(canvas.width / 2, canvas.height * 4.5, 90, "red", null, true));
    particlesArray.push(new BallParticle(canvas.width / 3.5, canvas.height * 3.25, 70, "blue", null, true));
    particlesArray.push(new BallParticle(canvas.width / 5 * 4, canvas.height * 4, 80, "green", null, true));
    particlesArray.push(new BallParticle(canvas.width / 5 * 3.1, canvas.height * 1.75, 50, "purple", null, true));
    particlesArray.push(new BallParticle(canvas.width / 8, canvas.height * 2.5, 60, "yellow", null, true));

    particlesArray.push(new ImageParticle(canvas.width / 4, canvas.height * 2, spidermanFalling.src, {x: 1.7, y: 1.7}, {x: 0, y: -11}));

    setTimeout(() => {
        //particlesArray.push(new LetterParticle("3", "red", 650, 5, canvas.width / 2, canvas.height / 1.82, null, null, false));
        particlesArray.push(new LetterParticle("production designer DARREN GIFFORD", "black", 60, 7, canvas.width / 4, canvas.height * 1.5, {x: canvas.width / 4, y: canvas.height / 2}));

        setTimeout(() => {
            particlesArray.push(new CircleParticle(canvas.width / 2, canvas.height, null,1, canvas.width, "black"));
            setTimeout(() => {
                scene5();
            }, 3000);
        }, 4000);
    }, 5000);

    //particlesArray.push(new LetterParticle("written by YOUR MOM", "black", 100, 5, canvas.width / 4, canvas.height * 1.5, {x: canvas.width / 4, y: canvas.height / 2}, 3));
}

let angleTimer;
function scene5() {
    clearScene("black", null, 0.3);

    for (let i = 0; i < 100; i++) {
        particlesArray.push((new StarParticle()));
    }

    particlesArray.push(new CircleParticle(canvas.width / 2, 20, "white", 0.01, 200, "#fff5e1", null, 0, Math.PI * 2, {x: 1, y: 0.15}));
    particlesArray.push(new ImageParticle(canvas.width / 2.35, -1500, spidermanFalling.src, {x: 0.5, y: 0.5}, {x: 0, y: 0}, {x: canvas.width / 2.35, y: canvas.height / 2.5}));

    particlesArray.push(new BallParticle(canvas.width / 2, canvas.height * -2, 20, "red", null, true, canvas.width / 2));
    particlesArray.push(new BallParticle(canvas.width / 2.2, canvas.height * -2.4, 15, "blue", null, true, canvas.width / 2));
    particlesArray.push(new BallParticle(canvas.width / 1.9, canvas.height * -2.2, 17, "green", null, true, canvas.width / 2));
    particlesArray.push(new BallParticle(canvas.width / 1.8, canvas.height * -2.8, 10, "purple", null, true, canvas.width / 2));
    particlesArray.push(new BallParticle(canvas.width / 1.7, canvas.height * -2.6, 12, "yellow", null, true, canvas.width / 2));

    corners = 20;
    let size = 0;
    for (let i = 0; i < 4; i++) {
        size += 150;
        //particlesArray.push(new WebParticle(canvas.width / 2, 20, "white", i, false, {x: 1, y: 0.15}, 0.1));
        particlesArray.push(new NonagonParticle(canvas.width / 2, 20, size, "#fff5e1", false, {x: 1, y: 0.15}, 0.4));
    }


    //particlesArray.push(new LineParticle(0, canvas.height, 90, "black", {x: canvas.width, y: canvas.height}, 100));



    angleTimer = setInterval(addAngle, 20);
    function addAngle() {
        //angle+=0.0004;
        angle+=0.001;
    }

    setTimeout(() => {
        particlesArray.push(new LetterParticle("music by MICHEAL GIACCHINO", "white", 60, 7, canvas.width / 3.2, canvas.height / 15 * 14));
    }, 4000);

    setTimeout(() => {
        zoomCanvas(0.01, 10, 0.0075, canvas.width / 2, canvas.height / 4);
        setTimeout(() => {
            scene6();
        }, 3000);
    }, 9000);
}

function scene6() {
    clearScene("black", null, 0.4);

    createRandomLines(110, 25, 0.2);

    setTimeout(() => {
        particlesArray.push(new LetterParticle("SPIDER-", "red", 210, 9999, canvas.width / 8, -500, {x: canvas.width / 8, y: canvas.height /2}, 3, false, "white"));
        particlesArray.push(new LetterParticle("MAN", "red", 210, 9999, canvas.width / 2, -500, {x: canvas.width / 2, y: canvas.height /2}, 4, false, "white"));
        particlesArray.push(new LetterParticle("3", "red", 210, 9999, canvas.width / 1.275, -500, {x: canvas.width / 1.275, y: canvas.height /2}, 5, false, "white"));
        setTimeout(() => {
            audio.pause();
            buttonContainerEle.style.opacity = "1";
            buttonContainerEle.style.pointerEvents = "auto";
            document.getElementById("background").style.opacity = "0.4";
            canvas.style.border = "2px solid red";
        }, 3750);
    }, 3000);
}

function createRandomLines(interval = 250, amount = 10, lineWidth = 0.5) {
    let timeoutTime = 0
    for (let i = 0; i < amount; i++) {
        setTimeout(() => {
            let startPosition = {};
            let endPosition = {};
            //Verticaal
            if (Math.random() > 0.5) {
                //Omhoog
                if (Math.random() > 0.5) {
                    startPosition = {x: canvas.width * Math.random(), y: canvas.height};
                    endPosition = {x: canvas.width * Math.random(), y: -500};
                }
                //Omlaag
                else {
                    startPosition = {x: canvas.width * Math.random(), y: 0};
                    endPosition = {x: canvas.width * Math.random(), y: canvas.height + 500};
                }
            }
            //Horizontaal
            else {
                //Link naar rechts
                if (Math.random() > 0.5) {
                    startPosition = {x: 0, y: canvas.height * Math.random()};
                    endPosition = {x: canvas.width + 500, y: canvas.height * Math.random()};
                }
                //Rechts naar links
                else {
                    startPosition = {x: canvas.width, y: canvas.height * Math.random()};
                    endPosition = {x: -500, y: canvas.height * Math.random()};
                }
            }
            particlesArray.push(new LineParticle(startPosition.x, startPosition.y, lineWidth, "white", {
                x: endPosition.x,
                y: endPosition.y
            }, 99999));
        }, timeoutTime);
        timeoutTime+=interval;
    }
}

//LineInterval is Ruimte tussen lijnen
//Offset is hoeveel de lijnen maximaal schuin kunnen staan
function createGrid(gridHeight, timeToLive, xLineInterval, xOffset, yLineInterval, yLineIntervalModifier, animated = false) {
    let numberOfLines = Math.floor(canvas.width * 2 / xLineInterval);
    //Hoeveel de xOffset aangepast moet worden, doe dit keer 2 om het effect te spiegelen op de helft
    let xOffsetInterval = xOffset / numberOfLines * 2;
    for (let x = -canvas.width / 2; x < canvas.width * 1.5; x+=xLineInterval) {
        particlesArray.push(new LineParticle(x, canvas.height, 5, "rgba(0,0,0,0.6)", {x: x + xOffset, y: gridHeight}, timeToLive));
        xOffset -= xOffsetInterval;
    }

    let reversed = false;
    for (let y = canvas.height; y > gridHeight; y-=yLineInterval) {
        if (reversed) {
            particlesArray.push(new LineParticle(canvas.width, y, 5, "rgba(0,0,0,0.6)", {x: 0, y: y}, timeToLive, animated));
        }
        else {
            particlesArray.push(new LineParticle(0, y, 5, "rgba(0,0,0,0.6)", {x: canvas.width, y: y}, timeToLive, animated));
        }
        yLineInterval -= yLineIntervalModifier;
        if (yLineInterval < 10) {yLineInterval = 10;}
        reversed = !reversed;
    }
}

let zoomTimer
function zoomCanvas(duration = 10, level = 1, interval = 0.001, x = canvas.width / 2, y = canvas.height / 2) {
    //De tijd tussen elke zoom frame
    let zoomSpeed = duration;
    //1 is dubbel het zoom niveau
    let zoomLevel = level;
    //Hoeveel er gezoomt wordt per frame
    let zoomInterval = interval;
    let loopMax = Math.round(zoomLevel / zoomInterval);
    let loopCount = 0;
    zoomTimer = setInterval(zoomIn, zoomSpeed);
    function zoomIn() {
        loopCount++;
        context.translate(x, y);
        context.scale(1 + zoomInterval, 1 + zoomInterval);
        context.translate(-x, -y);
        if(loopCount > loopMax) {
            clearInterval(zoomTimer)
        }
    }
}

let spinTimer
function spinCanvas(duration = 10, speed = 0.1) {
    let maxDuration = duration;
    let spinIncrement = speed;
    let spinDuration = 0;
    spinTimer = setInterval(spin, 10);
    function spin() {
        spinDuration+=10;
        context.translate(canvas.width / 2, canvas.height / 2);
        context.rotate(spinIncrement * Math.PI / 180);
        context.translate(-canvas.width / 2, -canvas.height / 2);
        if(spinDuration > maxDuration) {
            clearInterval(spinTimer);
        }
    }
}

function randomIntFromRange(min, max) {
    return Math.floor(Math.random() * (max - min + 1) + min);
}

function animate() {
    animationId = requestAnimationFrame(animate);
    //Deze globalaplha bepaald de trail effects van de particles
    context.globalAlpha = trailAlpha;
    context.fillStyle = backgroundColor;
    context.fillRect(0, 0, canvas.width, canvas.height);
    if (backgroundImage) {
        context.drawImage(backgroundImage, 0, 0, canvas.width, canvas.height);
    }

    for (let i = 0; i < particlesArray.length; i++) {
        //Deze globalAlpha bepaald de doorzichtigheid van particles
        if (particlesArray[i].alpha) {
            if (particlesArray[i].alpha <= 0 || particlesArray[i].size <= 0) {
                particlesArray.splice(i, 1);
            } else {
                context.globalAlpha = particlesArray[i].alpha;
                particlesArray[i].update();
                particlesArray[i].draw();
                context.globalAlpha = trailAlpha;
            }
        }
    }
}

animate();

function resetCanvas(imageSRC) {
    backgroundImage = new Image();
    if (imageSRC) {
        backgroundImage.src = imageSRC;
    }
    context.globalAlpha = 1;
    context.fillStyle = 'black';
    context.fillRect(0, 0, canvas.width, canvas.height);
}

let playButtonEle = document.getElementById("playButton");
let buttonContainerEle = document.getElementById("centerButtonContainer");
playButtonEle.addEventListener("click", () => {
    document.getElementById("background").style.opacity = "0.005";
    canvas.style.border = "2px solid darkred";
    buttonContainerEle.style.opacity = "0";
    buttonContainerEle.style.pointerEvents = "none";
    initOutro();
});

let zoomSliderEle = document.getElementById("zoomSlider");
zoomSliderEle.addEventListener("change", () => {
    let scaleLevel = parseInt(zoomSliderEle.value) / 10;
    canvas.style.transform = "translate(-50%, -50%) scale(" + scaleLevel + ")";
});

let selectedScene = 0;
let sceneNumberEle = document.getElementById("sceneNumber");
sceneNumberEle.addEventListener("change", () => {
    selectedScene = parseInt(sceneNumberEle.value);
});
//endregion




