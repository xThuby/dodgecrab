
enum Direction {
    Left,
    Top,
    Right,
    Bottom,
}

const startOptions: cabinet.StartOptions = {
    title: "Dodge Crab",
    howToPlay: "Overlev så lenge som mulig!",
};

cabinet.start(startOptions);

let gameOverCounter = -1;

const WobblyEnemy = SpriteKind.create()
const WallEnemy = SpriteKind.create()
const NetEnemy = SpriteKind.create()

const MAX_DASH_TIME = 15;
const DASH_SPEED = 120;
const NORMAL_SPEED = 50;

scene.setBackgroundImage(assets.image`Scene`)
info.setScore(0)

info.setLife(3)

let invulnFrames = 0
let dashCounter = -1;
let dashDirX = 0;
let dashDirY = 0;

let playerSprite = sprites.create(assets.image`Player`, SpriteKind.Player)

playerSprite.fx = 500;
playerSprite.fy = 500;
controller.moveSprite(playerSprite, NORMAL_SPEED, NORMAL_SPEED)
playerSprite.setStayInScreen(true)

game.onUpdate(function () {
    if (gameOverCounter > 0) {
        gameOverCounter -= 1;
        if (gameOverCounter <= 0)
            cabinet.gameOver(info.score())
        return;
    }

    updateWobblyEnemies()
    updateNetEnemies()
    if (invulnFrames > 0) {
        invulnFrames -= 1
        playerSprite.setFlag(SpriteFlag.Invisible, invulnFrames % 2 == 0)
    } else {
        playerSprite.setFlag(SpriteFlag.Invisible, false)
    }


    let inputX = (controller.right.isPressed() ? 1 : 0) - (controller.left.isPressed() ? 1 : 0);
    let inputY = (controller.down.isPressed() ? 1 : 0) - (controller.up.isPressed() ? 1 : 0);
    if (controller.A.isPressed() && (inputX != 0 || inputY != 0) && dashCounter <= 0) {
        dashCounter = MAX_DASH_TIME;
        dashDirX = inputX;
        dashDirY = inputY;
        playerSprite.startEffect(effects.trail, MAX_DASH_TIME * 20)

        invulnFrames = MAX_DASH_TIME / 2;

        if (dashDirX != 0 && dashDirY != 0) {
            dashDirX *= 0.7071067812
            dashDirY *= 0.7071067812
        }
    }

    if (dashCounter > 0) {
        controller.moveSprite(playerSprite, 0, 0);
        playerSprite.vx = dashDirX * DASH_SPEED;
        playerSprite.vy = dashDirY * DASH_SPEED;

        dashCounter -= 1;
        if (dashCounter <= 0) {
            dashCounter = -1;
            controller.moveSprite(playerSprite, NORMAL_SPEED, NORMAL_SPEED);
        }
    }
})


game.onUpdateInterval(1000, function () {
    spawnWobblyEnemy(50)
})

game.onUpdateInterval(5000, function () {
    if (info.score() > 1200) {
        spawnNetEnemy(50)
    }
})

game.onUpdateInterval(10000, function () {
    if (info.score() > 500) {
        if (randint(0, 100) < 75) spawnWallEnemy(30)
    } else if (info.score() > 30) {
        if (randint(0, 100) < 50) spawnWallEnemy(20)
    }
})

game.onUpdateInterval(500, function () {
    if (gameOverCounter <= 0)
        info.changeScoreBy(10)
})


info.onLifeZero(() => {
    effects.melt.startScreenEffect()
    playerSprite.sayText("Å NEI!")
    controller.moveSprite(playerSprite, 0, 0)
    gameOverCounter = 200

    playerSprite.destroy(effects.disintegrate, 2000);

    for (let it of sprites.allOfKind(WobblyEnemy)) {
        it.destroy()
    }
    for (let it of sprites.allOfKind(WallEnemy)) {
        it.destroy()
    }
    for (let it of sprites.allOfKind(NetEnemy)) {
        it.destroy()
    }
})

sprites.onOverlap(SpriteKind.Player, WobblyEnemy, function (sprite: Sprite, otherSprite: Sprite) {
    if (invulnFrames <= 0)
        otherSprite.destroy(effects.bubbles, 250);
    hurtPlayer()
})
sprites.onOverlap(SpriteKind.Player, WallEnemy, function (sprite: Sprite, otherSprite: Sprite) {
    hurtPlayer()
})
sprites.onOverlap(SpriteKind.Player, NetEnemy, function (sprite: Sprite, otherSprite: Sprite) {
    if (otherSprite.data.hazard) {
        hurtPlayer()
    }
})


function hurtPlayer() {
    if (invulnFrames <= 0) {
        info.changeLifeBy(-1)
        invulnFrames = 100
        playerSprite.startEffect(effects.rings, 100);
        playerSprite.sayText("OUCH!");
    }
}


function updateWobblyEnemies() {
    for (let it of sprites.allOfKind(WobblyEnemy)) {
        let t = game.runtime()
        if (it.data.direction == Direction.Left || it.data.direction == Direction.Right) {
            it.y += Math.cos(t * 0.001) * 0.3
        } else {
            it.x += Math.sin(t * 0.001) * 0.3
        }
    }
}

function updateNetEnemies() {
    for (let it of sprites.allOfKind(NetEnemy)) {
        let time_alive = (game.runtime() - it.data.spawn_time) / 1000
        if (time_alive > 1.25) {
            it.setImage(assets.image`enemyNet`)
            it.data.hazard = true
        } else {
            let t = 1 - time_alive / 1.25
            it.setScale(1 - t * t)
        }
        if (time_alive >= it.data.lifetime) {
            sprites.destroy(it, effects.disintegrate, 0.5)
        }
    }
}

function spawnWobblyEnemy(speed: number) {
    let enemyX = 0
    let enemyY = 0
    let enemyVX = 0
    let enemyVY = 0
    let enemyDir = randint(0, 3) as Direction
    let margin = 10
    let kind: number
    let enemyImage: Image
    if (enemyDir == Direction.Top)
        enemyDir = Direction.Bottom
    if (enemyDir == Direction.Left) {
        enemyVX = speed
        enemyX = -10
        enemyY = randint(margin, screen.height - margin)
        enemyImage = assets.image`enemy1`
        kind = WobblyEnemy
    } else if (enemyDir == Direction.Right) {
        enemyVX = -speed
        enemyX = screen.width + 10
        enemyY = randint(margin, screen.height - margin)
        enemyImage = assets.image`enemy1`
        kind = WobblyEnemy
    } else if (enemyDir == Direction.Bottom) {
        enemyVY = -speed
        enemyY = screen.height + 10
        enemyX = randint(margin, screen.width - margin)
        enemyImage = assets.image`enemy1`
        kind = WobblyEnemy
    }

    let enemy = sprites.create(enemyImage, kind)
    enemy.x = enemyX
    enemy.vx = enemyVX
    enemy.y = enemyY
    enemy.vy = enemyVY
    enemy.data = {
        direction: enemyDir
    }
    return enemy
}

function spawnWallEnemy(speed: number) {
    let margin = -50
    let kind: number = WallEnemy
    let enemyVY = speed
    let enemyY = -10
    let enemyX = randint(margin, screen.width - margin)
    let enemyImage = assets.image`enemyWall`

    let enemy = sprites.create(enemyImage, kind)
    enemy.x = enemyX
    enemy.vx = 0
    enemy.y = enemyY
    enemy.vy = enemyVY
    enemy.data = {
        direction: Direction.Top
    }
    return enemy
}

function spawnNetEnemy(speed: number) {
    let margin = 10

    let enemy = sprites.create(assets.image`enemyNetWarning`, NetEnemy)
    enemy.x = randint(margin, screen.width - margin)
    enemy.y = randint(margin, screen.height - margin)
    enemy.vx = 0
    enemy.vy = 0
    enemy.data = {
        spawn_time: game.runtime(),
        lifetime: 6,
        hazard: false,
    }
    return enemy
}
