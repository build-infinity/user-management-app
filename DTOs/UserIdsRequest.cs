using System.ComponentModel.DataAnnotations;

public record UserIdsRequest
{
    [Required]
    [MinLength(1)]
    public int[] UserIds { get; init; } = [];
}
