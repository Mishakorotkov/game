import express from 'express';
import nunjucks from 'nunjucks';
import pg from 'pg';

const jsonParser = express.json();

let app = express();


let last_json = 
{
	"event_id": null, 
	"user_id": null
};


nunjucks.configure('templates', {
    autoescape: true,
    express: app
});

const { Pool } = pg;

let wh = 0//переменная для определения причины неудачи регистрации на мероприятие

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'enter_member',
  password: 'pipyka12345',
  port: 5432,
});
async function sql(zap) {
  return new Promise((resolve, reject) => {
    pool.query(zap, (err, res) => {
      if (err) {
        console.error('Error', err.stack);
        reject(err);
      } else {
        resolve(res.rows);
      }
    });
  });
}
//создание таблиц
//sql('CREATE TABLE events (id SERIAL PRIMARY KEY, name VARCHAR(255) NOT NULL, total_seats INT NOT NULL);');
//sql('CREATE TABLE bookings (id SERIAL PRIMARY KEY, event_id INT NOT NULL, user_id VARCHAR(255) NOT NULL, created_at TIMESTAMP DEFAULT NOW(), CONSTRAINT fk_event FOREIGN KEY (event_id) REFERENCES events(id));');
app.use(express.urlencoded({ extended: false }));

app.get('/succes', function (req, res) {
    res.send('УСПЕХ');
});

app.get('/failure', function (req, res) {
	if(wh==1){
		res.send('закончились места');
	}
	else if(wh==2) {
		res.send('вы уже бронировали это мероприятие');
	}
    wh=0
});

app.get('/', function (req, res) {
    res.render('page.html');
});

app.post('/', async function (req, res) {
	let qq3 = String(req.body.id_sob);
	let qq4 = String(req.body.id);
	let x = await sql(`SELECT COUNT(event_id) FROM bookings WHERE event_id = ` + qq3 + `;`);//количество людей на этом мероприятии
	let y = await sql(`SELECT total_seats FROM events WHERE id = ` + qq3 + `;`);//количество мест на этом мероприятии
	let z = await sql(`SELECT COUNT(id) FROM bookings WHERE event_id = ` + qq3 + ` AND user_id = '` + qq4 + `';`);//проверка на то не зарегистрирован ли уже пользователь на это мероприятие
	let x2 = Number(x[0].count);
	let y2 = y[0].total_seats;
	let z2 = Number(z[0].count);
	console.log(x2, y2, z2);
	if (x2 < y2 && z2==0) {
		await sql(`INSERT INTO bookings (event_id, user_id) VALUES (`+ qq3 + `, '` + qq4 + `');`);
		last_json['event_id'] = qq3;
		last_json['user_id'] = qq4;
		res.redirect('/succes');
	}
	else {
		if(x2>=y2){
			wh=1
		}
		else{
			wh=2
		}
		res.redirect('/failure');
	}
});


app.get('/create', function (req, res) {
    res.render('page_new.html');
});

app.post('/create', async function (req, res) {
	let q3 = String(req.body.name_mer);
	let q4 = String(req.body.numb_mer);
	await sql(`INSERT INTO events (name, total_seats) 
	VALUES ('`+ q3 + `', '` + q4 + `');`);
});

app.post('/api/bookings/reserve', jsonParser, function (req, res) {//не до конца понял что здесь должно быть, поэтому буду отправлять json с данными последней регистрации
	console.log(last_json)
	res.json(last_json);
});

app.use(function(req, res) {
	res.status(404).send('not found');
});

app.listen(3000, function() {
	console.log('running');
});