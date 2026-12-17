#  É a versão do Node.js que vamos instalar dentro do nosso contêiner, para que consigamos instalar as dependências e executar os comandos;
FROM node:20


#  É o diretório de trabalho do contêiner, o sistema operacional do contêiner é Linux, então os caminhos dentro do Linux são assim, eles começam com / diferente do Windows que é C:
WORKDIR /app


# Copia o arquivo de dependências para dentro o contêiner e o . significa o diretório atual, pois o arquivo Dockerfile está no mesmo nível do package.json;
COPY package.json . 


# Instala as dependências necessárias para que o projeto possa funcionar com todas as bibliotecas que tem instaladas nele;
RUN npm install 


# Copia todo o código para dentro do contêiner, o . serve para referenciar o diretório atual;
COPY . . 


# Expõe a porta que a aplicação usa;
EXPOSE 3000 


# É o comando para iniciar/rodar a nossa aplicação
CMD ["npm", "start"] 