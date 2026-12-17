import express from "express"
import { PrismaClient } from "@prisma/client"
import swaggerUi from "swagger-ui-express"
import swaggerDocument from "../swagger.json" with { type: "json" }

const port = 3000
const app = express()
const prisma = new PrismaClient()

app.use(express.json())
app.use("/docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument))

app.get("/movies", async (req, res) => {
    try {
        const totalMovies = await prisma.movie.count()

        const averageDuration = await prisma.movie.aggregate({
            _avg: {
                duration: true,
            },
        })

        const movies = await prisma.movie.findMany({
            orderBy: {
                title: "asc",
            },
            include: {
                genres: true,
                languages: true,
            },
        })

        const moviesResponse = {
            totalMovies,
            averageDuration: Number(averageDuration._avg.duration?.toFixed(2) ?? 0),
            movies,
        }
        return res.json(moviesResponse)
    } catch (error) {
        return res
            .status(500)
            .send({ message: "Erro interno ao buscar filmes" })
    }
})

app.post("/movies", async (req, res) => {
    const { title, genre_id, language_id, oscar_count, release_date } = req.body

    try {
        const movieWithSameTitle = await prisma.movie.findFirst({
            where: { title: { equals: title, mode: "insensitive" } },
        })

        if (movieWithSameTitle) {
            return res.status(409).send({
                message: "Já existe um filme cadastrado com esse título",
            })
        }

        await prisma.movie.create({
            data: {
                title,
                genre_id,
                language_id,
                oscar_count,
                release_date: new Date(release_date),
            },
        })
    } catch (error) {
        return res.status(500).send({ message: "Falha ao cadastrar um filme" })
    }

    res.status(201).send()
})

app.put("/movies/:id", async (req, res) => {
    //pegar o id do registro que será atualizado
    const id = Number(req.params.id)

    try {
        const movie = await prisma.movie.findUnique({
            where: {
                id,
            },
        })

        if (!movie) {
            return res.status(404).send({ message: "Filme não encontrado" })
        }

        const data = { ...req.body }
        data.release_date = data.release_date
            ? new Date(data.release_date)
            : undefined
        //pegar os dados do filme que será atualizado e atualizar ele no prisma
        await prisma.movie.update({
            where: {
                id,
            },
            data: data,
        })
    } catch (error) {
        res.status(500).send({
            message: "Falha ao atualizar o registro do filme",
        })
    }
    //retornar o status correto informando que o filme foi atualizado
    res.status(200).send()
})

app.delete("/movies/:id", async (req, res) => {
    const id = Number(req.params.id)

    try {
        const movie = await prisma.movie.findUnique({ where: { id } })

        if (!movie) {
            return res
                .status(404)
                .send({ message: "O filme não foi encontrado" })
        }

        await prisma.movie.delete({ where: { id } })
    } catch (error) {
        return res
            .status(500)
            .send({ message: "Não foi possível remover o filme" })
    }

    res.status(200).send()
})

app.get("/movies/:genreName", async (req, res) => {
    try {
        const movieFilteredByGenreName = await prisma.movie.findMany({
            include: {
                genres: true,
                languages: true,
            },
            where: {
                genres: {
                    name: {
                        equals: req.params.genreName,
                        mode: "insensitive",
                    },
                },
            },
        })

        res.status(200).send(movieFilteredByGenreName)
    } catch (error) {
        res.status(500).send({ message: "Falha ao filtrar filmes por gênero" })
    }
})

app.put("/genres/:id", async (req, res) => {
    const id = Number(req.params.id)
    const { name } = req.body

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).send({ message: "ID inválido" })
    }

    if (!name || typeof name !== "string" || name.trim() === "") {
        return res.status(400).send({ message: "Nome de gênero inválido" })
    }

    try {
        const genre = await prisma.genre.findUnique({
            where: {
                id,
            },
        })

        if (!genre) {
            return res.status(404).send({ message: "Gênero não encontrado" })
        }

        const existingGenre = await prisma.genre.findFirst({
            where: {
                name: { equals: name, mode: "insensitive" },
                id: { not: Number(id) },
            },
        })

        if (existingGenre) {
            return res
                .status(409)
                .send({ message: "Este nome de gênero já existe." })
        }

        const updatedGenre = await prisma.genre.update({
            where: {
                id,
            },
            data: {
                name,
            },
        })

        return res.status(200).send(updatedGenre)
    } catch (error) {
        return res.status(500).send({
            message: "Falha ao atualizar o gênero",
        })
    }
})

app.post("/genres", async (req, res) => {
    const { name } = req.body

    if (!name || typeof name !== "string" || name.trim() === "") {
        return res.status(400).send({ message: "Nome de gênero inválido" })
    }

    const normalizedName = name.trim()

    try {
        const existingGenre = await prisma.genre.findFirst({
            where: {
                name: { equals: normalizedName, mode: "insensitive" },
            },
        })

        if (existingGenre) {
            return res
                .status(409)
                .send({ message: "Este nome de gênero já existe" })
        }

        const genreCreated = await prisma.genre.create({
            data: {
                name: normalizedName,
            },
        })

        return res.status(201).send(genreCreated)
    } catch (error) {
        return res
            .status(500)
            .send({ message: "Erro ao cadastrar novo gênero" })
    }
})

app.get("/genres", async (req, res) => {
    try {
        const genres = await prisma.genre.findMany({
            orderBy: {
                name: "asc",
            },
        })

        return res.status(200).json(genres)
    } catch (error) {
        return res.status(500).send({ message: "Erro ao listar gêneros" })
    }
})

app.delete("/genres/:id", async (req, res) => {
    const id = Number(req.params.id)

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).send("ID inválido")
    }

    try {
        const genre = await prisma.genre.findUnique({
            where: {
                id,
            },
        })

        if (!genre) {
            return res.status(404).send({ message: "Gênero não encontrado" })
        }

        await prisma.genre.delete({
            where: {
                id,
            },
        })

        return res.status(200).send({ message: "Gênero removido com sucesso" })
    } catch (error) {
        return res.status(500).send({ message: "Falha ao deletar gênero" })
    }
})

app.listen(port, () => {
    console.log(`Servidor em execução na porta ${port}`)
})
