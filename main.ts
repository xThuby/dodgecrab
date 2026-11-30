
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

let playerCount = 2

const WobblyEnemy = SpriteKind.create()
const WallEnemy = SpriteKind.create()
const NetEnemy = SpriteKind.create()

const MAX_DASH_TIME = 15;
const DASH_SPEED = 120;
const NORMAL_SPEED = 50;

interface Player {
    num: number,
    sprite?: Sprite,
    invulnFrames: number,
    dashCounter: number,
    dashDirX: number,
    dashDirY: number,
    deathTimer: number,
}

const player1: Player = {
    num: 0,
    invulnFrames: -1,
    dashCounter: -1,
    dashDirX: 0,
    dashDirY: 0,
    deathTimer: -1,
}

const player2: Player = {
    num: 1,
    invulnFrames: -1,
    dashCounter: -1,
    dashDirX: 0,
    dashDirY: 0,
    deathTimer: -1,
}

const players = [player1, player2]

//let playerSprite = sprites.create(assets.image`Player`, SpriteKind.Player)

scene.setBackgroundImage(assets.image`Scene`)
info.setScore(0)


function preparePlayer(p: Player) {
    if (p.num == 0) {
        p.sprite = sprites.create(assets.image`Player1`, SpriteKind.Player)
        controller.player1.moveSprite(p.sprite, NORMAL_SPEED, NORMAL_SPEED)
        info.player1.setLife(3)
    }
    else {
        p.sprite = sprites.create(assets.image`Player2`, SpriteKind.Player)
        controller.player2.moveSprite(p.sprite, NORMAL_SPEED, NORMAL_SPEED)
        info.player2.setLife(3)
    }
    p.sprite.fx = 500;
    p.sprite.fy = 500;
    p.sprite.setStayInScreen(true)
    p.sprite.data = {
        ref: p
    }
}

for (let i = 0; i < playerCount; i++) preparePlayer(players[i])

game.onUpdate(function () {
    if (gameOverCounter > 0) {
        gameOverCounter -= 1;
        if (gameOverCounter <= 0)
            cabinet.gameOver(info.score())
        return;
    }

    updateWobblyEnemies()
    updateNetEnemies()

    for (let i = 0; i < playerCount; i++) updatePlayer(players[i])
})

function updatePlayer(p: Player) {
    if (p.invulnFrames > 0) {
        p.invulnFrames -= 1
        p.sprite.setFlag(SpriteFlag.Invisible, p.invulnFrames % 2 == 0)
    } else {
        p.sprite.setFlag(SpriteFlag.Invisible, false)
    }


    let inputX = (controller.right.isPressed() ? 1 : 0) - (controller.left.isPressed() ? 1 : 0);
    let inputY = (controller.down.isPressed() ? 1 : 0) - (controller.up.isPressed() ? 1 : 0);
    if (controller.A.isPressed() && (inputX != 0 || inputY != 0) && p.dashCounter <= 0) {
        p.dashCounter = MAX_DASH_TIME;
        p.dashDirX = inputX;
        p.dashDirY = inputY;
        p.sprite.startEffect(effects.trail, MAX_DASH_TIME * 20)

        p.invulnFrames = MAX_DASH_TIME / 2;

        if (p.dashDirX != 0 && p.dashDirY != 0) {
            p.dashDirX *= 0.7071067812
            p.dashDirY *= 0.7071067812
        }
    }

    if (p.dashCounter > 0) {
        controller.moveSprite(p.sprite, 0, 0);
        p.sprite.vx = p.dashDirX * DASH_SPEED;
        p.sprite.vy = p.dashDirY * DASH_SPEED;

        p.dashCounter -= 1;
        if (p.dashCounter <= 0) {
            p.dashCounter = -1;
            controller.moveSprite(p.sprite, NORMAL_SPEED, NORMAL_SPEED);
        }
    }
}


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

info.player1.onLifeZero(function () {
    onLifeZero(player1)
})
info.player2.onLifeZero(function () {
    onLifeZero(player2)
})

function onLifeZero(p: Player) {
    p.sprite.sayText("Å NEI!")
    controller.moveSprite(p.sprite, 0, 0)
    p.deathTimer = 200
    p.sprite.destroy(effects.disintegrate, 2000);
}

sprites.onOverlap(SpriteKind.Player, WobblyEnemy, function (sprite: Sprite, otherSprite: Sprite) {
    if (sprite.data.ref.invulnFrames <= 0)
        otherSprite.destroy(effects.bubbles, 250);
    hurtPlayer(sprite.data.ref)
})
sprites.onOverlap(SpriteKind.Player, WallEnemy, function (sprite: Sprite, otherSprite: Sprite) {
    hurtPlayer(sprite.data.ref)
})
sprites.onOverlap(SpriteKind.Player, NetEnemy, function (sprite: Sprite, otherSprite: Sprite) {
    if (otherSprite.data.hazard) {
        hurtPlayer(sprite.data.ref)
    }
})


function hurtPlayer(p: Player) {
    if (p.invulnFrames <= 0) {
        if (p.num == 0)
            info.player1.changeLifeBy(-1)
        else
            info.player2.changeLifeBy(-1)
        p.invulnFrames = 100
        p.sprite.startEffect(effects.rings, 100);
        p.sprite.sayText("OUCH!");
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
