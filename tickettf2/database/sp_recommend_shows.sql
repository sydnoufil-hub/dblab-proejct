USE TicketWaala;
GO

CREATE OR ALTER PROCEDURE dbo.sp_RecommendShows
    @MovieId INT
AS
BEGIN
    SET NOCOUNT ON;

    SELECT TOP 5
        s.show_id,
        s.screen_id,
        m.title,
        t.name AS theater_name,
        t.location,
        s.show_time,
        s.price,
        s.available_seats,
        m.rating,
        (
            (s.available_seats * 0.4) +
            (m.rating * 5) -
            (s.price * 0.2) -
            (ABS(DATEDIFF(MINUTE, GETDATE(), s.show_time)) / 60.0)
        ) AS recommendation_score
    FROM dbo.Shows s
    INNER JOIN dbo.Movies m ON s.movie_id = m.movie_id
    INNER JOIN dbo.Theaters t ON s.theater_id = t.theater_id
    WHERE s.movie_id = @MovieId
      AND s.show_time > GETDATE()
    ORDER BY recommendation_score DESC;
END;
GO
