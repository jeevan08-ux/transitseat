import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { setupApp } from './app.setup';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  setupApp(app);
  app.enableCors({ origin: 'http://localhost:4200' });


  const config = new DocumentBuilder()
    .setTitle('TransitSeat API')
    .setDescription('Bus ticket booking platform')
    .setVersion('0.1')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, config));
  
  await app.listen(process.env.PORT ?? 4317);
}
void bootstrap();
