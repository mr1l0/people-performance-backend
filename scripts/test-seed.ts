import { PrismaService } from '../src/prisma/prisma.service';
import { TestDataSeed } from '../src/database/seeds/test-data.seed';
import { ConfigService } from '@nestjs/config';

async function runTestSeed() {
  const configService = new ConfigService();
  const prisma = new PrismaService(configService);
  await prisma.onModuleInit();
  const testDataSeed = new TestDataSeed(prisma);

  try {
    console.log('🌱 Iniciando carga de dados de teste...');
    
    // Seed test data
    const testData = await testDataSeed.seedTestData();
    
    console.log('✅ Dados de teste criados com sucesso!');
    console.log('📊 Resumo dos dados criados:');
    console.log(`   - Empresas: ${Object.keys(testData.companies).length}`);
    console.log(`   - Usuários: ${Object.keys(testData.users).length}`);
    console.log(`   - Times: ${Object.keys(testData.teams).length}`);
    console.log(`   - Senha padrão: ${testData.credentials.password}`);
    
    // Verificar dados no banco
    const companiesCount = await prisma.company.count();
    const usersCount = await prisma.appUser.count();
    const teamsCount = await prisma.team.count();
    
    console.log('\n🔍 Verificação no banco de dados:');
    console.log(`   - Total de empresas: ${companiesCount}`);
    console.log(`   - Total de usuários: ${usersCount}`);
    console.log(`   - Total de times: ${teamsCount}`);
    
    // Aguardar um pouco para demonstrar que os dados estão lá
    console.log('\n⏳ Aguardando 3 segundos antes da limpeza...');
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // Cleanup test data
    console.log('\n🧹 Iniciando limpeza dos dados de teste...');
    await testDataSeed.cleanupTestData();
    
    // Verificar limpeza
    const companiesAfter = await prisma.company.count();
    const usersAfter = await prisma.appUser.count();
    const teamsAfter = await prisma.team.count();
    
    console.log('✅ Limpeza concluída!');
    console.log('🔍 Verificação pós-limpeza:');
    console.log(`   - Total de empresas: ${companiesAfter}`);
    console.log(`   - Total de usuários: ${usersAfter}`);
    console.log(`   - Total de times: ${teamsAfter}`);
    
    console.log('\n🎉 Teste de carga e limpeza de dados concluído com sucesso!');
    
  } catch (error) {
    console.error('❌ Erro durante o teste:', error);
    
    // Tentar fazer limpeza mesmo em caso de erro
    try {
      console.log('🧹 Tentando limpeza de emergência...');
      await testDataSeed.cleanupTestData();
      console.log('✅ Limpeza de emergência concluída.');
    } catch (cleanupError) {
      console.error('❌ Erro na limpeza de emergência:', cleanupError);
    }
    
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runTestSeed();