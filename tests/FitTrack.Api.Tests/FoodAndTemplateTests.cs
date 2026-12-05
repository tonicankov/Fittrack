using System.Net;
using System.Net.Http.Json;
using FitTrack.Api.Domain;
using FitTrack.Api.Features.Foods;
using FitTrack.Api.Features.Templates;

namespace FitTrack.Api.Tests;

[Collection(ApiCollection.Name)]
public class FoodAndTemplateTests(ApiFactory factory)
{
    [Fact]
    public async Task Saving_a_food_with_the_same_name_updates_it_and_moves_it_to_the_top()
    {
        var member = await factory.RegisterAsync();

        await member.Client.PostAsync<SavedFoodDto>("/api/foods", new { name = "Oats", calories = 350, proteinG = 12m });
        await member.Client.PostAsync<SavedFoodDto>("/api/foods", new { name = "Skyr", calories = 120, proteinG = 20m });
        await member.Client.PostAsync<SavedFoodDto>("/api/foods", new { name = "Oats", calories = 380, proteinG = 13m });

        var foods = await member.Client.GetAsync<List<SavedFoodDto>>("/api/foods");

        Assert.Equal(new[] { "Oats", "Skyr" }, foods.Select(f => f.Name).ToArray());
        Assert.Equal(380, foods[0].Calories);
    }

    [Fact]
    public async Task Foods_are_validated_private_and_deletable()
    {
        var member = await factory.RegisterAsync();
        var stranger = await factory.RegisterAsync();

        var invalid = await member.Client.PostAsJsonAsync("/api/foods", new { name = "", calories = -1 });
        var food = await member.Client.PostAsync<SavedFoodDto>("/api/foods", new { name = "Banana", calories = 100 });
        var strangersDelete = await stranger.Client.DeleteAsync($"/api/foods/{food.Id}");
        var delete = await member.Client.DeleteAsync($"/api/foods/{food.Id}");

        Assert.Equal(HttpStatusCode.BadRequest, invalid.StatusCode);
        Assert.Empty(await stranger.Client.GetAsync<List<SavedFoodDto>>("/api/foods"));
        Assert.Equal(HttpStatusCode.NotFound, strangersDelete.StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, delete.StatusCode);
        Assert.Empty(await member.Client.GetAsync<List<SavedFoodDto>>("/api/foods"));
    }

    [Fact]
    public async Task Templates_keep_exercises_sets_and_cardio_and_can_be_renamed_and_deleted()
    {
        var member = await factory.RegisterAsync();

        var template = await member.Client.PostAsync<TemplateDto>("/api/templates", new
        {
            name = "Push day",
            exercises = new object[]
            {
                new { name = "Bench Press", exerciseId = "Barbell_Bench_Press_-_Medium_Grip", kind = "Strength", sets = new[] { new { reps = 8, weightKg = 80m }, new { reps = 6, weightKg = 85m } } },
                new { name = "Running", exerciseId = "fittrack-running", kind = "Cardio", durationSeconds = 900, sets = Array.Empty<object>() },
            },
        });

        Assert.Equal("Push day", template.Name);
        Assert.Equal(2, template.Exercises[0].Sets.Count);
        Assert.Equal(85m, template.Exercises[0].Sets[1].WeightKg);
        Assert.Equal(ExerciseKind.Cardio, template.Exercises[1].Kind);
        Assert.Equal(900, template.Exercises[1].DurationSeconds);

        var renamed = await (await member.Client.PutAsJsonAsync($"/api/templates/{template.Id}", new
        {
            name = "Push day A",
            exercises = new[] { new { name = "Pushups", exerciseId = "Pushups", kind = "Strength", sets = new[] { new { reps = 20, weightKg = 0m } } } },
        })).ReadAsync<TemplateDto>();
        Assert.Equal("Push day A", renamed.Name);
        Assert.Single(renamed.Exercises);

        var stranger = await factory.RegisterAsync();
        Assert.Empty(await stranger.Client.GetAsync<List<TemplateDto>>("/api/templates"));

        Assert.Equal(HttpStatusCode.NoContent, (await member.Client.DeleteAsync($"/api/templates/{template.Id}")).StatusCode);
        Assert.Empty(await member.Client.GetAsync<List<TemplateDto>>("/api/templates"));
    }

    [Fact]
    public async Task A_template_needs_a_name_and_exercises()
    {
        var member = await factory.RegisterAsync();

        var response = await member.Client.PostAsJsonAsync("/api/templates", new { name = "", exercises = Array.Empty<object>() });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }
}
