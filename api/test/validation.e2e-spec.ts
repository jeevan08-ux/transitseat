import { Body, Controller, INestApplication, Post } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { setupApp } from '../src/app.setup';
import { RegisterDto } from '../src/auth/dto/register.dto';

@Controller('test-register')
class TestRegisterController {
  @Post()
  register(@Body() dto: RegisterDto) {
    return { email: dto.email };
  }
}

describe('Validation and error format (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [TestRegisterController],
    }).compile();
    app = moduleRef.createNestApplication();
    setupApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('accepts a valid body', async () => {
    const res = await request(app.getHttpServer())
      .post('/test-register')
      .send({ email: 'asha@example.com', password: 'Secret#123', name: 'Asha' });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ email: 'asha@example.com' });
  });

  it('returns every validation problem in the standard error shape', async () => {
    const res = await request(app.getHttpServer())
      .post('/test-register')
      .send({ email: 'not-an-email', password: 'short', name: 'Asha' });
    expect(res.status).toBe(400);
    expect(res.body.statusCode).toBe(400);
    expect(res.body.error).toBe('Bad Request');
    expect(res.body.path).toBe('/test-register');
    expect(typeof res.body.timestamp).toBe('string');
    expect(res.body.message).toEqual(
      expect.arrayContaining([
        expect.stringContaining('email'),
        expect.stringContaining('password'),
      ]),
    );
  });

  it('rejects fields that are not in the DTO', async () => {
    const res = await request(app.getHttpServer())
      .post('/test-register')
      .send({
        email: 'asha@example.com',
        password: 'Secret#123',
        name: 'Asha',
        role: 'ADMIN',
      });
    expect(res.status).toBe(400);
    expect(res.body.message).toEqual(
      expect.arrayContaining([expect.stringContaining('role')]),
    );
  });

  it('returns unknown routes in the same error shape', async () => {
    const res = await request(app.getHttpServer()).get('/nothing-here');
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Not Found');
    expect(res.body.path).toBe('/nothing-here');
  });
});